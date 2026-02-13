# Citizen Loop - Unified Urban Sustainability and Civic Engagement Platform

Hackathon-ready web app for reporting city issues, running admin operations, and publishing transparent SDG-aligned analytics.

## Stack
- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Supabase (Postgres, Auth, Storage)
- Leaflet + OpenStreetMap
- Recharts

## Routes
- `/` Landing
- `/report` User issue submission
- `/my` User issues (own issues only)
- `/issue/[id]` User issue detail + timeline
- `/public` Public transparency dashboard
- `/admin` Admin operations dashboard
- `/admin/issue/[id]` Admin issue detail (full lifecycle actions)

## 1) Supabase Setup
1. Create a Supabase project.
2. Open `SQL Editor` and run `supabase/schema.sql`.
3. Use app signup/login to generate real data.
4. Optional only: run `supabase/seed.sql` if you want demo data.
5. Optional for manual signup testing: in `Authentication -> Providers -> Email`, disable confirm email.
6. If you previously seeded demo data and want only real data, run `supabase/clear_demo_seed.sql`.

## 2) Environment Variables
Create `.env.local` in project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

PowerShell shortcut:

```powershell
@"
NEXT_PUBLIC_SUPABASE_URL=PASTE_URL_HERE
NEXT_PUBLIC_SUPABASE_ANON_KEY=PASTE_ANON_KEY_HERE
"@ | Set-Content .env.local
```

## 3) Run Locally
```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Real Data Mode (No Seed)
1. Sign up a normal account from `/report` or `/my`.
2. Promote that account to admin in Supabase SQL editor:
```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where email = 'YOUR_ADMIN_EMAIL'
);
```
3. Login on `/admin` with that same admin email/password.

## Roles and Security
- Roles are only `user` and `admin` in `profiles.role`.
- RLS rules enforce:
- `user`: insert own issues, read only own issues/timeline, no issue lifecycle edits.
- `admin`: read/update/delete all issues, insert timeline updates, manage internal notes.
- Public reads only safe fields through `public.public_issues_safe` and `/api/public/issues`.
- Private fields are not exposed publicly (`reporter_id`, profile data, internal notes).

## Admin Operations Enabled
- Edit category, priority, description
- Change status across lifecycle
- Assign/reassign department
- Set/update SLA deadline (with quick presets in UI)
- Set/edit SDG goal and SDG target
- Add public timeline updates
- Add internal admin-only notes
- Resolve with note and proof image
- Reopen and close issues

## API Endpoints (Secured)
- `PATCH /api/issues/:id`
- `POST /api/issues/:id/timeline`
- `POST /api/issues/:id/resolve`
- `POST /api/issues/:id/reopen`
- `GET /api/admin/metrics`
- `GET /api/public/issues`

## Quick Permission Test
1. Login as a normal user and create an issue from `/report`.
2. Open `/my` and confirm the issue appears.
3. Login as a different normal user and confirm first user issue is not visible.
4. Login as admin from `/admin` with your promoted admin account.
5. Update status/department/SLA/SDG of any issue and save.
6. Open `/admin/issue/[id]`, add timeline update, add internal note, resolve/reopen/close.
7. Check `/public` and confirm metrics/map update without exposing private user fields.
