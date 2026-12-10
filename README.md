# What a Lad - Podcast HQ

Private React/Vite dashboard with Supabase Auth + Postgres and Vercel Node serverless functions. Shared team workspace (not separate per-user episode data).

## Features
- Login-only landing page; no public registration UI. Disable public signups in Supabase as instructed below.
- Overview, recording/release calendar, episode library and production statuses.
- Wishlist with priority, outreach status, contact, notes and a shortcut to plan an episode.
- YouTube channel totals and latest 100 public uploads (up to two pages of the uploads playlist), with views, likes, comments, search, ranking, and manual refresh. Fetches when opening the dashboard. No historical snapshots or private analytics; the channel totals are live API data, not simulated.
- Admin-only user list, creation, email/name/role/password edits and deletion. Admins cannot delete or demote themselves. Accounts are created with confirmed emails; share initial credentials securely. Members can edit all podcast data.
- NZ calendar and dates, responsive layout.

## 1. Create the Supabase project
1. Go to https://supabase.com/dashboard and create a new project (use a dedicated project for this app).
2. Open SQL Editor, create a new query, paste the entire `supabase/schema.sql` file, and run it.
3. Go to Authentication > configuration/settings (Sign In / Providers or equivalent). Disable **Allow new users to sign up**. Leave email/password sign-in enabled. Disable unused auth providers and anonymous sign-ins. This is essential: hiding signup in the UI alone does not block signup at the Auth API.
4. In Authentication > Users, manually create your first account using Add user > Create new user. Use your own email and a strong unique password, and enable auto-confirm if shown. Do not use an existing password.
5. In SQL Editor, run the following, replacing the example email and display name:

```sql
update public.profiles
set role = 'admin', display_name = 'Your name'
where id = (select id from auth.users where email = 'you@example.com');
```

Verify that one row was updated (or run `select * from public.profiles;`). The trigger automatically creates member profiles for future accounts.

## 2. Configure credentials
In Supabase, use the project Connect dialog / API Keys settings to get the project URL, publishable key (legacy anon key also works), and secret key (legacy service_role also works).

In Google Cloud, rotate the YouTube key that was shared in chat; restrict its replacement to YouTube Data API v3. The code is preconfigured for `@whataladpodcast` and will resolve the channel by handle. Do not paste a real key into any source code or GitHub commit.

Copy `.env.example` to `.env.local` for local development, or set these directly in Vercel > project > Settings > Environment Variables:

| Variable | Value | Visibility |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL | Browser safe |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable or anon key | Browser safe |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret or service_role key | Server only |
| `YOUTUBE_API_KEY` | Your replacement YouTube key | Server only |
| `YOUTUBE_CHANNEL_HANDLE` | `@whataladpodcast` | Server only, optional |

Never add `VITE_` to the secret keys. The Vite build intentionally exposes only the two browser-safe Supabase variables. The API functions authenticate bearer tokens and enforce role permissions server-side. Database policies reject unauthenticated requests, and users cannot directly grant themselves admin roles. The Supabase service role bypasses RLS; keep it private.

## 3. Deploy to Vercel
1. Extract this ZIP, then create a private GitHub repository and upload the *contents* of the project folder (include hidden files such as `.gitignore`, but never upload `.env.local`).
2. In Vercel, choose Add New > Project, import the repository, and select Vite. Build command: `npm run build`. Output directory: `dist`. Node.js 22 or newer (choose a Vercel-supported LTS version).
3. Add the environment variables above to the production and any required preview environments, then deploy.
4. In Supabase Auth URL configuration, set Site URL to the Vercel production URL. Password login does not use an OAuth redirect.
5. Open your Vercel site and sign in as your initial admin. Team & users appears only for admins. Add the rest of your team there.

## 4. Local development
Requires Node.js 22+ and npm. In the project folder:

```bash
npm install
npx vercel dev
```

Use Vercel dev for the full stack; plain `npm run dev` runs the frontend only and will not serve `/api` functions. `npm run build` builds the frontend. The hosted Vercel functions use standard request/response handlers.

## 5. Test checklist
- Signed out: only login shown; direct calls to `/api/users` and `/api/youtube` return 401.
- Public Auth signup disabled in Supabase; verify a public signup request is rejected.
- Admin can add a test member, edit details and delete the test member. Test member cannot access Team & users or directly call `/api/users` (403).
- Create an episode with recording and release dates. Verify it appears in the calendar. Edit status to recorded; verify it appears in the recorded tab. Test persistence after reload.
- Add a wishlist guest and use the calendar icon to plan an episode. The wishlist entry remains until you delete it or mark it confirmed.
- Check YouTube statistics and manual refresh. Confirm figures against the public channel (subscriber counts are rounded by YouTube). Missing data displays a dash.
- Test mobile layout.

## Limitations / deployment notes
- No live Supabase project, credentials or Vercel deployment were available during development. The backend files passed Node syntax checks; npm registry access was blocked in the build environment, so the full install, bundler build, browser and live integrations must be verified at deployment.
- This is a single-team dashboard, with members intentionally able to edit shared podcast records. Set up a separate Supabase project for another podcast or organisation. Admins should only create accounts for trusted teammates.
- YouTube private analytics, historical charts, automatic scheduled background sync and more than 100 recent uploads are not included. The app reads fresh public totals on dashboard load and refresh; no YouTube data is stored in Supabase.
- If signup is enabled in Supabase, an external user could create an account through the Auth API. Disabling new user signup is required before public deployment.
- Supabase user editing spans Auth and a profile table, so errors may cause a partial update; retry the edit if that happens. For account password changes use a secure channel. No automated password reset email flow is included.
- Choose a Vercel plan that permits your usage; Hobby is intended for eligible personal, non-commercial use.

Official documentation: https://supabase.com/docs/reference/javascript/auth-admin-createuser and https://developers.google.com/youtube/v3/docs/channels/list
