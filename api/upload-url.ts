// POST /api/upload-url
// Header: Authorization: Bearer <supabase access token>
// Body:   { unitId, kind: 'updates' | 'rewards' | 'photos', contentType, size }
// Verifies the caller is an admin of that unit (for 'photos', an approved member of it), then returns a short-lived presigned PUT URL.
// The browser uploads the file straight to the private B2 bucket with that URL.
import { createClient } from '@supabase/supabase-js';
import {
  ALLOWED_TYPES,
  IMAGE_KINDS,
  MAX_UPLOAD_BYTES,
  UPLOAD_URL_TTL_SECONDS,
  UUID_RE,
  buildKey,
  getB2,
  json,
  presign,
  type ImageKind,
} from './_lib/b2.js';

export async function POST(request: Request): Promise<Response> {
  const auth = request.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/i.test(auth)) return json({ error: 'Sign in to upload images.' }, 401);

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const b2 = getB2();
  if (!supabaseUrl || !anonKey || !b2) return json({ error: 'Image uploads are not configured.' }, 503);

  let body: { unitId?: unknown; kind?: unknown; contentType?: unknown; size?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }
  const { unitId, kind, contentType, size } = body;
  if (typeof unitId !== 'string' || !UUID_RE.test(unitId)) return json({ error: 'Invalid unit.' }, 400);
  if (typeof kind !== 'string' || !IMAGE_KINDS.includes(kind as ImageKind)) return json({ error: 'Invalid upload type.' }, 400);
  if (typeof contentType !== 'string' || !Object.hasOwn(ALLOWED_TYPES, contentType)) {
    return json({ error: 'Only JPEG, PNG or WebP images are allowed.' }, 400);
  }
  if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0 || size > MAX_UPLOAD_BYTES) {
    return json({ error: 'Image is too large. Maximum is 1.5 MB.' }, 413);
  }

  // Validate the caller's Supabase session, then ask the database (is_unit_admin) as that user.
  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return json({ error: 'Your session has expired. Sign in again.' }, 401);
  if (kind === 'photos') {
    // Program photo wall: any approved member of the unit may add photos.
    const { data: isMember, error: memberError } = await supabase.rpc('is_unit_member', { check_unit: unitId });
    if (memberError) return json({ error: 'Could not verify unit membership.' }, 502);
    if (isMember !== true) return json({ error: 'Only members of this unit can add photos.' }, 403);
  } else {
    const { data: isAdmin, error: adminError } = await supabase.rpc('is_unit_admin', { check_unit: unitId });
    if (adminError) return json({ error: 'Could not verify unit admin access.' }, 502);
    if (isAdmin !== true) return json({ error: 'Only admins of this unit can upload images.' }, 403);
  }

  const key = buildKey(unitId, kind as ImageKind, ALLOWED_TYPES[contentType]);
  const uploadUrl = await presign(b2, 'PUT', key, UPLOAD_URL_TTL_SECONDS, contentType);
  return json({
    uploadUrl,
    contentType,
    imageUrl: `/api/image?key=${encodeURIComponent(key)}`,
  });
}
