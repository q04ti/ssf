// POST /api/push-notify
// Called by Supabase Database Webhooks on INSERT into programs, circulars and unit_updates.
// Header: x-webhook-secret: <PUSH_WEBHOOK_SECRET>
// Sends a push alert to every approved member of the unit that owns the new row.
import { approvedMemberIds, getAdminClient, json, sendToUsers } from './_lib/push.js';

interface WebhookBody {
  type?: string;
  table?: string;
  record?: Record<string, unknown> | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function clip(text: unknown, max: number): string {
  const s = typeof text === 'string' ? text.trim().replace(/\s+/g, ' ') : '';
  return s.length > max ? `${s.slice(0, max - 3)}...` : s;
}

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.PUSH_WEBHOOK_SECRET;
  if (!secret || request.headers.get('x-webhook-secret') !== secret) return json({ error: 'Not allowed.' }, 401);

  const admin = getAdminClient();
  if (!admin) return json({ error: 'Push is not configured.' }, 503);

  let body: WebhookBody;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }
  if (body.type !== 'INSERT' || !body.record) return json({ ok: true, skipped: true });

  const rec = body.record;
  const unitId = typeof rec.unit_id === 'string' && UUID_RE.test(rec.unit_id) ? rec.unit_id : null;
  const rowId = typeof rec.id === 'string' && UUID_RE.test(rec.id) ? rec.id : null;
  if (!unitId || !rowId) return json({ ok: true, skipped: true });

  const { data: unit } = await admin.from('units').select('name, slug, status').eq('id', unitId).maybeSingle();
  if (!unit || unit.status !== 'approved') return json({ ok: true, skipped: true });
  const base = `/u/${unit.slug}`;

  let payload;
  switch (body.table) {
    case 'programs':
      payload = {
        title: `New program: ${clip(rec.title, 70)}`,
        body: `${unit.name} · ${clip(rec.venue, 60)}`,
        url: `${base}/programs/${rowId}`,
        tag: `program-${rowId}`,
      };
      break;
    case 'circulars':
      payload = {
        title: `New circular: ${clip(rec.title, 70)}`,
        body: clip(rec.body, 110) || unit.name,
        url: `${base}/circulars`,
        tag: `circular-${rowId}`,
      };
      break;
    case 'unit_updates':
      payload = {
        title: clip(rec.title, 80) || `Update from ${unit.name}`,
        body: clip(rec.body, 110) || unit.name,
        url: base,
        tag: `update-${rowId}`,
      };
      break;
    default:
      return json({ ok: true, skipped: true });
  }

  const members = await approvedMemberIds(admin, unitId);
  // Do not alert the person who posted it.
  const author = typeof rec.created_by === 'string' ? rec.created_by : null;
  const sent = await sendToUsers(
    admin,
    members.filter((id) => id !== author),
    payload,
  );
  return json({ ok: true, sent });
}
