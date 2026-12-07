// POST /api/dissolve-unit
// Header: Authorization: Bearer <supabase access token>
// Body:   { unit_id, confirm_name }
// Permanently deletes a unit via the dissolve_unit RPC (caller must be a unit admin and type the exact name),
// then best-effort deletes the unit's images from B2.
// The B2 application key needs the listFiles and deleteFiles capabilities.
import { createClient } from '@supabase/supabase-js';
import { UUID_RE, encodeKey, getB2, json } from './_lib/b2.js';

const IMAGE_TABLES = ['unit_updates', 'reward_items', 'programs'] as const;
const IMAGE_URL_KEY_RE = /^\/api\/image\?key=(.+)$/;
const MAX_LIST_PAGES = 50;
const DELETE_CONCURRENCY = 8;

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

async function listKeys(b2: NonNullable<ReturnType<typeof getB2>>, prefix: string): Promise<string[]> {
  const keys: string[] = [];
  let token: string | null = null;
  for (let page = 0; page < MAX_LIST_PAGES; page++) {
    const url = new URL(b2.base);
    url.searchParams.set('list-type', '2');
    url.searchParams.set('prefix', prefix);
    if (token) url.searchParams.set('continuation-token', token);
    const res = await b2.client.fetch(url.toString(), { method: 'GET' });
    if (!res.ok) throw new Error('list failed');
    const xml = await res.text();
    for (const m of xml.matchAll(/<Key>([\s\S]*?)<\/Key>/g)) keys.push(decodeXml(m[1]));
    const truncated = /<IsTruncated>true<\/IsTruncated>/.test(xml);
    const next = /<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(xml);
    if (!truncated || !next) break;
    token = decodeXml(next[1]);
  }
  return keys;
}

export async function POST(request: Request): Promise<Response> {
  const auth = request.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/i.test(auth)) return json({ error: 'Sign in to dissolve a unit.' }, 401);

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return json({ error: 'The server is not configured.' }, 503);

  let body: { unit_id?: unknown; confirm_name?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }
  const { unit_id: unitId, confirm_name: confirmName } = body;
  if (typeof unitId !== 'string' || !UUID_RE.test(unitId)) return json({ error: 'Invalid unit.' }, 400);
  if (typeof confirmName !== 'string' || confirmName.length === 0) {
    return json({ error: 'Type the exact unit name to confirm.' }, 400);
  }

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return json({ error: 'Your session has expired. Sign in again.' }, 401);
  const { data: isAdmin, error: adminError } = await supabase.rpc('is_unit_admin', { check_unit: unitId });
  if (adminError) return json({ error: 'Could not verify unit admin access.' }, 502);
  if (isAdmin !== true) return json({ error: 'Only admins of this unit can dissolve it.' }, 403);

  // Collect image keys before the rows disappear. Failures here never block the dissolve.
  const keys = new Set<string>();
  const b2 = getB2();
  if (b2) {
    try {
      for (const key of await listKeys(b2, `units/${unitId.toLowerCase()}/`)) keys.add(key);
    } catch {
      // B2 listing unavailable (missing listFiles?). Continue without it.
    }
    for (const table of IMAGE_TABLES) {
      try {
        const { data } = await supabase.from(table).select('image_url').eq('unit_id', unitId);
        for (const row of (data ?? []) as Array<{ image_url?: string | null }>) {
          const m = row.image_url ? IMAGE_URL_KEY_RE.exec(row.image_url) : null;
          if (!m) continue;
          try {
            const key = decodeURIComponent(m[1]);
            // Only this unit's own objects, so a crafted image_url cannot delete another unit's files.
            if (key.startsWith(`units/${unitId.toLowerCase()}/`)) keys.add(key);
          } catch {
            // ignore malformed url
          }
        }
      } catch {
        // table or column missing, ignore
      }
    }
  }

  const { error: rpcError } = await supabase.rpc('dissolve_unit', { target_unit_id: unitId, confirm_name: confirmName });
  if (rpcError) {
    const msg = rpcError.message || '';
    if (msg.includes('name_mismatch')) return json({ error: 'The name you typed does not match the unit name.' }, 400);
    if (msg.includes('not_unit_admin')) return json({ error: 'Only admins of this unit can dissolve it.' }, 403);
    if (msg.includes('unit_not_found')) return json({ error: 'This unit no longer exists.' }, 404);
    if (/dissolve_unit/.test(msg) && /function|schema cache/i.test(msg)) {
      return json({ error: 'Dissolve is not enabled yet. Run supabase/migrations/015_dissolve_unit.sql in the Supabase SQL Editor.' }, 502);
    }
    return json({ error: 'Could not dissolve the unit. Nothing was deleted.' }, 502);
  }

  let deleted = 0;
  if (b2 && keys.size > 0) {
    const queue = [...keys];
    const worker = async () => {
      for (let key = queue.shift(); key !== undefined; key = queue.shift()) {
        try {
          const res = await b2.client.fetch(`${b2.base}/${encodeKey(key)}`, { method: 'DELETE' });
          if (res.ok || res.status === 404) deleted++;
        } catch {
          // best effort
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(DELETE_CONCURRENCY, queue.length) }, worker));
  }
  return json({ ok: true, deleted });
}
