// GET /api/image?key=units/<unit>/<updates|rewards|photos>/<uuid>.<ext>
// The bucket is private, so saved image URLs point here. This redirects to a short-lived
// presigned GET URL. Keys are unguessable UUIDs and the key format is strictly validated.
import { KEY_RE, VIEW_URL_TTL_SECONDS, getB2, presign } from './_lib/b2.js';

export async function GET(request: Request): Promise<Response> {
  const key = new URL(request.url).searchParams.get('key') || '';
  if (!KEY_RE.test(key)) return new Response('Not found', { status: 404 });
  const b2 = getB2();
  if (!b2) return new Response('Not found', { status: 404 });
  const url = await presign(b2, 'GET', key.toLowerCase(), VIEW_URL_TTL_SECONDS);
  return new Response(null, {
    status: 302,
    headers: {
      Location: url,
      // Cache the redirect well inside the presigned URL lifetime.
      'Cache-Control': 'public, max-age=600, s-maxage=600',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
