# Handoff: new features that need setup outside the code

Everything below is already in the repo and deployed with the site. Each feature hides itself until its
database part exists, so nothing breaks while you set it up. Do the steps in order.

## 1. Database (Supabase SQL Editor, run in this order)

| File | What it adds | Feature |
| --- | --- | --- |
| `supabase/migrations/016_program_photos.sql` | `program_photos` table, RLS, 12-photo limit trigger | Photo wall on program pages |
| `supabase/migrations/017_unit_polls.sql` | `polls`, `poll_options`, `poll_votes`, RPCs `create_poll`, `vote_on_poll`, `get_unit_polls` | Polls on the unit home page |
| `supabase/migrations/018_push_subscriptions.sql` | `push_subscriptions`, `push_reminders_sent` | Phone alerts |

All three are safe to re-run. After running, check: open a program page (photo wall card shows),
open a unit home page as an admin (Polls card with "New poll" shows), open the dashboard (Phone alerts card shows once the VAPID key is set).

## 2. Photo wall (no extra setup beyond 016)

- Members add photos through `/api/upload-url` with `kind: "photos"`. The function checks `is_unit_member`.
- Files go to the same private B2 bucket under `units/<unit>/photos/<uuid>.<ext>` and are served by `/api/image`.
- A member can delete their own photo (`/api/delete-image` checks the `program_photos` row), admins can delete any.
- B2 needs the same keys that updates and rewards already use.

## 3. Phone alerts (web push)

1. Generate VAPID keys once: `npx web-push generate-vapid-keys`.
2. Vercel environment variables (Production):

   | Name | Value |
   | --- | --- |
   | `VITE_VAPID_PUBLIC_KEY` | public key (this one is shipped to the browser) |
   | `VAPID_PUBLIC_KEY` | same public key |
   | `VAPID_PRIVATE_KEY` | private key (server only) |
   | `VAPID_SUBJECT` | `mailto:you@example.com` |
   | `SUPABASE_SERVICE_ROLE_KEY` | service role key (server only, never `VITE_`) |
   | `PUSH_WEBHOOK_SECRET` | any long random string |
   | `CRON_SECRET` | any long random string |

3. Redeploy so `VITE_VAPID_PUBLIC_KEY` is baked into the build.
4. Supabase Dashboard -> Database -> Webhooks: create three webhooks (HTTP Request, POST) to
   `https://<site>/api/push-notify` with header `x-webhook-secret: <PUSH_WEBHOOK_SECRET>`, one each for
   INSERT on `public.programs`, `public.circulars`, `public.unit_updates`.
5. "Starts in about an hour" reminders: call `GET https://<site>/api/push-reminders` with header
   `Authorization: Bearer <CRON_SECRET>` every 15 to 30 minutes.
   - Vercel Pro: add `"crons": [{ "path": "/api/push-reminders", "schedule": "*/30 * * * *" }]` to `vercel.json`
     (Vercel adds the bearer header itself when `CRON_SECRET` is set). Not added by default because the
     Hobby plan rejects any cron more often than daily and would fail the deploy.
   - Any plan: Supabase `pg_cron` + `pg_net` calling the URL, or an outside scheduler.
6. Program times are read as India time (UTC+05:30) in `api/push-reminders.ts`.

Code: `src/lib/push.ts`, `src/components/PushToggle.tsx`, `public/push-sw.js` (loaded by the service worker through
`importScripts` in `vite.config.ts`), `api/push-notify.ts`, `api/push-reminders.ts`, `api/_lib/push.ts`.
iPhone only shows alerts after the site is added to the Home Screen (iOS 16.4+).

## 4. Polls (no extra setup beyond 017)

Admins create (2 to 6 options, optional close time), approved members vote and may change their vote until it closes.
Votes are never readable directly. Results come from `get_unit_polls`.

## 5. Dark mode

Opt-in: menu -> Appearance -> Light / Dark / Auto. Light is the default. Implementation: color tokens swapped under
`html.dark` at the end of `src/index.css` (screen only, so printed certificates stay light), plus `src/lib/colorScheme.ts`.
When you add a new component, use the `ssf-*` color tokens (`bg-white` also follows the theme) and it works in both.
Anything that needs white text on a colored surface should carry a `text-white` class on that element.

## 6. Malayalam

Menu -> Language. `src/lib/i18n.ts` holds a list of English -> Malayalam strings and `t('English text')` looks them up
(unknown text falls back to English). Switching reloads the page. Many screens are translated, long paragraphs and
admin screens mostly are not. To translate more: add the English text and its Malayalam to the list in `i18n.ts`,
then wrap the text in the component with `t('...')`. Have a Malayalam speaker review the current wording.

## 7. Other additions that need nothing

- QR scanner on the program page ("Scan QR"): uses the camera, `BarcodeDetector` or the `jsqr` package.
- Add to calendar (`.ics`), native share sheet, "Share my progress" image card, medal rank badges, keyboard-aware forms.
- Admin page already has 7 tabs (overview, programs, circulars, members, points, rewards, settings).
