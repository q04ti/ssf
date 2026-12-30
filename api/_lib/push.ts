// Server-only helpers for web push. Never import this from src/.
// Env (set in Vercel): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:...), SUPABASE_URL,
// SUPABASE_SERVICE_ROLE_KEY. The service role key bypasses row level security: it must never reach the browser.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type WebPush = typeof import('web-push');

let cached: WebPush | null = null;

async function getWebPush(): Promise<WebPush | null> {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim();
  if (!publicKey || !privateKey || !subject) return null;
  if (!cached) {
    const mod = (await import('web-push')) as unknown as WebPush & { default?: WebPush };
    cached = mod.default ?? mod;
    cached.setVapidDetails(subject, publicKey, privateKey);
  }
  return cached;
}

export function getAdminClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

export interface PushPayload {
  title: string;
  body: string;
  /** Path inside the site, for example /u/my-unit/programs/<id>. */
  url: string;
  /** Same tag replaces an older alert instead of stacking. */
  tag?: string;
}

interface SubRow {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** Sends one alert to every saved device of the given users. Dead subscriptions are removed. Returns how many were sent. */
export async function sendToUsers(admin: SupabaseClient, userIds: string[], payload: PushPayload): Promise<number> {
  const wp = await getWebPush();
  if (!wp || userIds.length === 0) return 0;
  const { data, error } = await admin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .in('user_id', userIds);
  if (error || !data) return 0;

  const message = JSON.stringify(payload);
  const dead: string[] = [];
  let sent = 0;
  await Promise.all(
    (data as SubRow[]).map(async (row) => {
      try {
        await wp.sendNotification({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, message, {
          TTL: 60 * 60 * 12,
        });
        sent += 1;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) dead.push(row.id);
      }
    }),
  );
  if (dead.length > 0) await admin.from('push_subscriptions').delete().in('id', dead);
  return sent;
}

/** Approved members of a unit. */
export async function approvedMemberIds(admin: SupabaseClient, unitId: string): Promise<string[]> {
  const { data } = await admin.from('unit_members').select('user_id').eq('unit_id', unitId).eq('status', 'approved');
  return (data ?? []).map((r: { user_id: string }) => r.user_id);
}
