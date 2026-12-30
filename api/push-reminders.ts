// GET or POST /api/push-reminders
// Run every 15 to 60 minutes (Vercel Cron on a Pro plan, or Supabase pg_cron / any scheduler).
// Header: Authorization: Bearer <CRON_SECRET>   (Vercel Cron adds this itself when CRON_SECRET is set)
// Sends "starts in about an hour" to members who tapped "I'm Coming". Each member gets it once per program.
import { getAdminClient, json, sendToUsers } from './_lib/push.js';

// Program times are stored without a time zone. SSF Kerala runs on India time (UTC+05:30, no daylight saving).
const IST_OFFSET_MS = 5.5 * 3_600_000;
const WINDOW_START_MIN = 30;
const WINDOW_END_MIN = 90;

function startMs(date: string, time: string): number | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  const t = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!d || !t) return null;
  return Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(t[1]), Number(t[2])) - IST_OFFSET_MS;
}

async function run(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get('authorization');
  if (!secret || auth !== `Bearer ${secret}`) return json({ error: 'Not allowed.' }, 401);

  const admin = getAdminClient();
  if (!admin) return json({ error: 'Push is not configured.' }, 503);

  const now = Date.now();
  // Fetch today and tomorrow in IST, then filter by the exact window.
  const istNow = new Date(now + IST_OFFSET_MS);
  const day = (offset: number) => new Date(istNow.getTime() + offset * 86_400_000).toISOString().slice(0, 10);
  const { data: programs, error } = await admin
    .from('programs')
    .select('id, unit_id, title, venue, date, start_time')
    .in('date', [day(0), day(1)]);
  if (error || !programs) return json({ error: 'Could not read programs.' }, 502);

  const due = programs.filter((p) => {
    const at = startMs(String(p.date), String(p.start_time));
    if (at === null) return false;
    const minutes = (at - now) / 60_000;
    return minutes >= WINDOW_START_MIN && minutes < WINDOW_END_MIN;
  });

  let total = 0;
  for (const p of due) {
    const { data: rsvps } = await admin.from('program_rsvps').select('user_id').eq('program_id', p.id).eq('status', 'going');
    const ids = (rsvps ?? []).map((r: { user_id: string }) => r.user_id);
    if (ids.length === 0) continue;
    const { data: already } = await admin.from('push_reminders_sent').select('user_id').eq('program_id', p.id).in('user_id', ids);
    const seen = new Set((already ?? []).map((r: { user_id: string }) => r.user_id));
    const fresh = ids.filter((id) => !seen.has(id));
    if (fresh.length === 0) continue;

    const { data: unit } = await admin.from('units').select('slug, name').eq('id', p.unit_id).maybeSingle();
    if (!unit) continue;
    // Record first, so a slow or repeated run can never double-send.
    await admin.from('push_reminders_sent').upsert(fresh.map((user_id) => ({ program_id: p.id, user_id })), { ignoreDuplicates: true });
    total += await sendToUsers(admin, fresh, {
      title: `Starts soon: ${String(p.title).slice(0, 70)}`,
      body: `${unit.name} · ${String(p.venue).slice(0, 60)}`,
      url: `/u/${unit.slug}/programs/${p.id}`,
      tag: `reminder-${p.id}`,
    });
  }
  return json({ ok: true, programs: due.length, sent: total });
}

export const GET = run;
export const POST = run;
