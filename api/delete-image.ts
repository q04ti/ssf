// POST /api/delete-image
// Header: Authorization: Bearer <supabase access token>
// Body:   { key }  (a B2 object key such as units/<unit>/updates/<uuid>.webp)
// Verifies the caller is an admin of the unit named in the key, then deletes the object from B2.
// The B2 application key needs the deleteFiles capability.
import { createClient } from '@supabase/supabase-js';
import { KEY_RE, encodeKey, getB2, json } from './_lib/b2.js';

export async function POST(request: Request): Promise<Response> {
  const auth = request.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/i.test(auth)) return json({ error: 'Sign in to delete images.' }, 401);

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const b2 = getB2();
  if (!supabaseUrl || !anonKey || !b2) return json({ error: 'Image storage is not configured.' }, 503);

  let body: { key?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }
  const { key } = body;
  if (typeof key !== 'string' || !KEY_RE.test(key)) return json({ error: 'Invalid image key.' }, 400);
  const unitId = key.split('/')[1];

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return json({ error: 'Your session has expired. Sign in again.' }, 401);
  const { data: isAdmin, error: adminError } = await supabase.rpc('is_unit_admin', { check_unit: unitId });
  if (adminError) return json({ error: 'Could not verify unit admin access.' }, 502);
  if (isAdmin !== true) {
    // A member may delete the photo they added themselves to the photo wall.
    let ownPhoto = false;
    if (key.split('/')[2]?.toLowerCase() === 'photos') {
      const { data: row } = await supabase
        .from('program_photos')
        .select('id')
        .eq('image_url', `/api/image?key=${encodeURIComponent(key)}`)
        .eq('uploaded_by', userData.user.id)
        .maybeSingle();
      ownPhoto = Boolean(row);
    }
    if (!ownPhoto) return json({ error: 'Only admins of this unit can delete images.' }, 403);
  }

  let res: Response;
  try {
    res = await b2.client.fetch(`${b2.base}/${encodeKey(key)}`, { method: 'DELETE' });
  } catch {
    return json({ error: 'Could not reach image storage.' }, 502);
  }
  if (res.ok || res.status === 404) return json({ ok: true });
  if (res.status === 401 || res.status === 403) {
    return json({ error: 'Image storage refused the delete. The B2 application key needs the deleteFiles capability.' }, 502);
  }
  return json({ error: 'Image storage could not delete the file.' }, 502);
}
