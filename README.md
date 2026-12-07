# SSF Unit Hub

Multi-tenant, unit-level web platform for SSF units in Kerala. Every unit gets its own independent mini-website (`/u/[unit-slug]`) with programs, one-tap RSVPs, circulars archive, calendar, leaderboard, check-in verification, and printable Silver/Gold certificates.

> **Scope Rule:** SSF Unit Hub is strictly **unit-level and autonomous**. District and Division are search/filter tags only—there is no state or district control hierarchy over units.

---

## Features Built

- **Platform Home (`/`)**: Live directory of SSF units, district & division filters, featured unit schedule/notices/leaderboard when active, and clean empty states when no units are published yet.
- **Public Unit Mini-Website (`/u/[slug]`)**:
  - **Unit Home**: Logo/monogram, stats, timeline feed (programs, circulars, updates, shoutouts), Upcoming Programs, Member of the Month spotlight, Monthly Top 5, and About section.
  - **Programs (`/u/[slug]/programs` & `/u/[slug]/programs/[id]`)**: Seat tracking (with Gold Priority reservation), one-tap "I'm Coming" RSVP, WhatsApp Share button, venue Check-In Code entry, and first-name-only attendee list.
  - **Circulars (`/u/[slug]/circulars`)**: Keyword search and month filter.
  - **Calendar (`/u/[slug]/calendar`)**: Monthly calendar grid with date selection.
  - **Leaderboard (`/u/[slug]/leaderboard`)**: Unit leaderboard with `This Month` and `All Time` toggles, levels (`New Member`, `Bronze`, `Silver`, `Gold`), and auto-awarded badges.
  - **Members (`/u/[slug]/members`)**: Privacy-safe list showing first name, level, and badges only (no phone or email).
- **Member Dashboard (`/dashboard`)**: My Units, Created Units, Upcoming RSVPs, Attendance History, Points History, and printable Silver/Gold Certificates (`/certificate/[unit-slug]`).
- **Unit Admin Dashboard (`/u/[slug]/admin`)**: Strictly scoped to that single unit. Create/edit/delete programs, mark attendance (+10 pts, +5 RSVP bonus), generate live Check-In Code + QR, confirm/reject check-in submissions, publish circulars/updates, approve/reject join requests, promote/demote unit admins, award points with reason & audit log, and update unit settings.
- **Subdomain-ready routing**: Includes `getSubdomainUnitSlug()` helper for future `[unit-slug].ssfhub.com` support.

---

## Set Up Supabase & Run Locally

1. Create a project at [supabase.com](https://supabase.com).
2. In your Supabase Dashboard, open **SQL Editor** -> **New query**.
3. Run [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) to create all tables, triggers, RPC functions, single-unit-per-person constraints, and RLS policies.
   - If upgrading an existing database that previously had seeded data, run [`supabase/migrations/002_clean_production.sql`](./supabase/migrations/002_clean_production.sql), [`supabase/migrations/003_one_unit_per_user.sql`](./supabase/migrations/003_one_unit_per_user.sql), and [`supabase/migrations/004_fix_core_flows.sql`](./supabase/migrations/004_fix_core_flows.sql).
   - Then run `002`..`008` in order as needed for a fresh database (`005` to `008` add integrity rules, rewards, unit update editing, and the table grants plus auth repair in [`008_grants_and_auth_repair.sql`](./supabase/migrations/008_grants_and_auth_repair.sql)).
4. In Supabase Dashboard, go to **Project Settings -> API** and copy your **Project URL** and **anon public key**.
5. Copy `.env.example` to `.env` in the project root and paste your values:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```
6. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```

---

## Deploy to Vercel

1. Push this repository to GitHub (`.env` is excluded by `.gitignore`).
2. Import the repository on [vercel.com](https://vercel.com).
3. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. `vercel.json` rewrites client-side routes to `/index.html`.
