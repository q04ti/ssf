import { supabase } from './supabase';

export const MAX_IMAGE_EDGE = 1600;
export const IMAGE_QUALITY = 0.8;
export const MAX_SOURCE_BYTES = 15 * 1024 * 1024; // refuse huge originals before decoding
export const MAX_UPLOAD_BYTES = 1_500_000; // must match api/_lib/b2.ts
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Scale so the longest edge is at most `maxEdge`. Never upscales. */
export function fitWithin(width: number, height: number, maxEdge = MAX_IMAGE_EDGE): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

async function compressImage(file: File): Promise<Blob> {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new Error('Choose a JPEG, PNG or WebP image.');
  if (file.size > MAX_SOURCE_BYTES) throw new Error('That image is too large. Choose one under 15 MB.');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('That image could not be read. Try a different file.');
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process the image in this browser.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  let blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', IMAGE_QUALITY));
  if (!blob || blob.type !== 'image/webp') {
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', IMAGE_QUALITY));
  }
  if (!blob) throw new Error('Could not process the image in this browser.');
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error('That image is still too large after shrinking. Try a smaller one.');
  return blob;
}

/**
 * Compresses the image, asks /api/upload-url for a presigned URL (admin of `unitId` only),
 * uploads straight to the B2 bucket, and returns the stable app URL to save with the record.
 * Throws an Error with a plain message on any failure.
 */
export async function uploadUnitImage(file: File, unitId: string, kind: 'updates' | 'rewards' | 'photos'): Promise<string> {
  const blob = await compressImage(file);
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in again to upload images.');

  let res: Response;
  try {
    res = await fetch('/api/upload-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ unitId, kind, contentType: blob.type, size: blob.size }),
    });
  } catch {
    throw new Error('Image upload failed. Check your connection and try again.');
  }
  const info = (await res.json().catch(() => null)) as { uploadUrl?: string; imageUrl?: string; error?: string } | null;
  if (!res.ok || !info?.uploadUrl || !info.imageUrl) {
    throw new Error(info?.error || 'Image upload is unavailable right now.');
  }

  try {
    const put = await fetch(info.uploadUrl, { method: 'PUT', headers: { 'Content-Type': blob.type }, body: blob });
    if (!put.ok) throw new Error('put failed');
  } catch {
    throw new Error('Image upload failed. Please try again.');
  }
  return info.imageUrl;
}

const STORED_KEY_RE = /^units\/[0-9a-f-]{36}\/(updates|rewards|photos)\/[0-9a-f-]{36}\.(jpg|png|webp)$/i;

/**
 * Best-effort: deletes the B2 object behind a stored `/api/image?key=...` URL.
 * Never throws. A failure only leaves an unreferenced file in the bucket.
 */
export async function deleteStoredImage(imageUrl: string | null | undefined): Promise<void> {
  if (!imageUrl) return;
  try {
    const match = /^\/api\/image\?key=([^&#]+)/.exec(imageUrl);
    if (!match) return;
    const key = decodeURIComponent(match[1]);
    if (!STORED_KEY_RE.test(key)) return;
    const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
    const token = data.session?.access_token;
    if (!token) return;
    const res = await fetch('/api/delete-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ key }),
    });
    if (!res.ok) console.warn('Could not delete the old image file.', res.status);
  } catch {
    console.warn('Could not delete the old image file.');
  }
}
