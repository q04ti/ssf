# SSF Unit Hub

Multi-tenant, unit-level web platform for SSF units in Kerala. Every unit gets its own independent mini-website (`/u/[unit-slug]`) with programs, one-tap RSVPs, circulars archive, calendar, leaderboard, check-in verification, and printable Silver/Gold certificates.

> **Scope Rule:** SSF Unit Hub is strictly **unit-level and autonomous**. District and Division are search/filter tags only—there is no state or district control hierarchy over units.

---

## Features Built (V1)

- **Platform Home (`/`)**: Hero search, District & Division tag filters, live units grid, Top Active Units this month, How It Works, and Create a Unit CTA.
- **Public Unit Mini-Website (`/u/[slug]`)**:
  - **Unit Home**: Logo, theme colour accent, stats, timeline feed (programs, circulars, updates, shoutouts), Upcoming Programs, Member of the Month spotlight, Monthly Top 5, and About section.
  - **Programs (`/u/[slug]/programs` & `/u/[slug]/programs/[id]`)**: Cards with seats left (including Gold Priority seat reservations), one-tap "I'm Coming" RSVP, WhatsApp Share button, venue Check-In Code entry, first-name-only attendee list, and post-event photos.
  - **Circulars (`/u/[slug]/circulars`)**: Keyword search + month filter + optional file attachment links.
  - **Calendar (`/u/[slug]/calendar`)**: Monthly calendar grid with date selection.
  - **Leaderboard (`/u/[slug]/leaderboard`)**: Unit-only leaderboard with `This Month` and `All Time` toggles, levels (`New Member`, `Bronze`, `Silver`, `Gold`), and auto-awarded badges.
  - **Members (`/u/[slug]/members`)**: Privacy-safe list showing first name, level, and badges only (no phone or email).
- **Member Dashboard (`/dashboard`)**: My Units, My Created Units (with rejection reasons & resubmit), My Upcoming RSVPs, My Attendance History, My Points History (read-only), and **Downloadable Certificate (`/certificate/[unit-slug]`)** for Silver (150+ pts) and Gold (300+ pts).
- **Unit Admin Dashboard (`/u/[slug]/admin`)**: Strictly scoped to that single unit. Create/edit/delete programs, mark attendance from checklist (+10 pts, +5 RSVP bonus), generate live Check-In Code + QR (expires `end_time + 2h`), confirm/reject check-in submissions, publish circulars/updates, approve/reject join requests, promote/demote unit admins, award points with mandatory reason & audit log, and customize unit settings.
- **Platform Admin (`/admin`)**: Approve/reject pending unit creation requests and suspend/reactivate units. Cannot edit a unit's internal programs or content.
- **Subdomain-ready routing**: Includes `getSubdomainUnitSlug()` helper for future `[unit-slug].ssfhub.com` support.

---

## Run Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

> **Local Demo Sandbox:** Without a `.env` file, the app automatically runs in **Local Demo Mode** using `localStorage` pre-seeded with **Karimbam Unit** (Kannur · Taliparamba), 3 upcoming programs, 2 past programs with photos, 3 circulars, 8 demo members, 1 Unit Admin, and 1 Platform Admin.

---

## Set Up Supabase (Step-by-Step)

You do **not** need the Supabase CLI. Follow these steps in your browser:

1. Create a free project at [supabase.com](https://supabase.com).
2. In your Supabase Dashboard, open **SQL Editor** -> **New query**.
3. Copy the entire contents of [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) and click **Run**.
   - This creates all tables (`profiles`, `units`, `unit_members`, `programs`, `program_rsvps`, `circulars`, `unit_updates`, `attendances`, `points_log`, `badges`, `checkin_codes`, `checkin_submissions`), automatic triggers (points/badges on attendance, creator becoming unit admin on approval), leaderboard/public RPC functions, RLS policies, and the `unit-assets` Storage bucket.
4. *(Optional demo seed in Supabase)* Open a new query in **SQL Editor**, paste [`supabase/migrations/002_seed_demo.sql`](./supabase/migrations/002_seed_demo.sql), and click **Run**.
5. In Supabase Dashboard, go to **Project Settings -> API** and copy your **Project URL** and **anon public key**.
6. Copy `.env.example` to `.env` in the project root and paste your values:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```
7. Restart `npm run dev`. The app will automatically switch from Local Demo Mode to your live Supabase backend.

---

## Demo Logins (Local Demo & Seed Script)

All seeded demo accounts use the password: **`DemoPass123!`** *(for local/demo testing only—change or remove before production)*.

| Role | Email | Notes |
| --- | --- | --- |
| **Platform Admin** | `platform@ssfhub.demo` | Can approve/reject/suspend units at `/admin` |
| **Unit Admin (Karimbam Unit)** | `admin@karimbam.demo` | Manages Karimbam Unit at `/u/karimbam-unit/admin` |
| **Gold Member (330 pts)** | `fahad@karimbam.demo` | Eligible for Gold Priority seats & Gold Certificate |
| **Silver Member (185 pts)** | `anas@karimbam.demo` | Eligible for Silver Certificate |
| **Bronze Member (90 pts)** | `salman@karimbam.demo` | Regular unit member |
| **Bronze Member (60 pts)** | `nihal@karimbam.demo` | Regular unit member |
| **New Member (30 pts)** | `shabeer@karimbam.demo` | Regular unit member |
| **New Member (25 pts)** | `irfan@karimbam.demo` | Regular unit member |
| **New Member (20 pts)** | `adnan@karimbam.demo` | Regular unit member |
| **New Member (0 pts)** | `junaid@karimbam.demo` | Regular unit member |

---

## Deploy to Vercel (Free Tier)

1. Push this repository to GitHub (make sure `.env` is **not** committed; `.gitignore` already excludes `.env`).
2. Import the repository on [vercel.com](https://vercel.com).
3. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. `vercel.json` is already included so client-side routes (`/u/karimbam-unit`, `/dashboard`, etc.) rewrite cleanly to `/index.html`.

---

## Verification Checklist

- [x] `npm run build` passes with zero errors (`tsc -b && vite build`).
- [x] App runs at localhost, home page loads, demo units list (`Karimbam Unit`) shows.
- [x] Visitor with NO login can view unit home, programs, circulars, calendar, leaderboard, and first-name-only members.
- [x] Visitor CANNOT see an admin page (`/u/karimbam-unit/admin` or `/admin`) — redirected to `/auth/login`.
- [x] Member can RSVP with one tap ("I'm Coming"), RSVP count increases.
- [x] Member CANNOT add points to themselves — no UI button or API path; `awardPoints` & RLS require `is_unit_admin`.
- [x] Unit Admin A can create a program in Unit A, but CANNOT create/edit anything in Unit B.
- [x] Unit Admin can mark attendance, and the member's points + leaderboard update correctly (`+10` attend, `+5` if RSVP'd).
- [x] Check-in code works for live venue check-in and rejects expired codes (`end_time + 2 hours`).
- [x] Platform Admin can approve a pending unit, and it then appears on the home page.
- [x] Site is responsive at `390px` mobile width with no horizontal scroll or overlapping elements.
- [x] No Supabase keys or real passwords are committed to git (`.env` is in `.gitignore`).
