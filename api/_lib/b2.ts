// Server-only helpers for Backblaze B2 (S3-compatible API). Never import this from src/.
// Credentials come from process.env only. They are never logged or returned to the client.
import { AwsClient } from 'aws4fetch';

export const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
export const MAX_UPLOAD_BYTES = 1_500_000; // 1.5 MB, client compresses well below this
export const UPLOAD_URL_TTL_SECONDS = 120;
export const VIEW_URL_TTL_SECONDS = 3600;

export type ImageKind = 'updates' | 'rewards' | 'photos';
export const IMAGE_KINDS: readonly ImageKind[] = ['updates', 'rewards', 'photos'];

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
export const UUID_RE = new RegExp(`^${UUID}$`, 'i');
export const KEY_RE = new RegExp(`^units/${UUID}/(updates|rewards|photos)/${UUID}\\.(jpg|png|webp)$`, 'i');

interface B2Config {
  client: AwsClient;
  base: string; // https://<endpoint>/<bucket>
}

export function getB2(): B2Config | null {
  const bucket = process.env.B2_BUCKET?.trim();
  const endpointRaw = process.env.B2_ENDPOINT?.trim();
  const keyId = process.env.B2_KEY_ID?.trim();
  const secret = process.env.B2_APPLICATION_KEY?.trim();
  if (!bucket || !endpointRaw || !keyId || !secret) return null;
  const host = endpointRaw.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  // s3.us-west-004.backblazeb2.com -> us-west-004
  const region = host.split('.')[1] || 'us-east-1';
  return {
    client: new AwsClient({ accessKeyId: keyId, secretAccessKey: secret, service: 's3', region }),
    base: `https://${host}/${bucket}`,
  };
}

export function buildKey(unitId: string, kind: ImageKind, ext: string): string {
  return `units/${unitId.toLowerCase()}/${kind}/${crypto.randomUUID()}.${ext}`;
}

export function encodeKey(key: string): string {
  return key.split('/').map(encodeURIComponent).join('/');
}

export async function presign(
  cfg: B2Config,
  method: 'GET' | 'PUT',
  key: string,
  expiresSeconds: number,
  contentType?: string
): Promise<string> {
  const url = new URL(`${cfg.base}/${encodeKey(key)}`);
  url.searchParams.set('X-Amz-Expires', String(expiresSeconds));
  const signed = await cfg.client.sign(url.toString(), {
    method,
    headers: contentType ? { 'Content-Type': contentType } : undefined,
    aws: { signQuery: true },
  });
  return signed.url;
}

export function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });
}
