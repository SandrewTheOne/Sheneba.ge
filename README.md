# Sheneba.ge

A bilingual Georgian/English marketplace MVP for architecture, design, engineering and construction. Next.js 15 App Router, React 19, TypeScript, Tailwind CSS and Lucide icons. All professional records are demonstration data; images are local generated architectural photography inspired by the supplied PDF.

## Run

Node.js 22+ and npm are required (validated on Node 24.19.0).

```bash
cd /workspace/Sheneba.ge
npm ci --no-audit --no-fund --cache /workspace/.npm-cache
npm run dev -- --port 3000
```

For production:

```bash
npm run build
npm run start -- --port 3000
```

Stop the dev server before running a production build. Both use `.next`. The marketplace examples can run without a backend. Account features require the Supabase settings below. Member-uploaded covers are served from Supabase Storage.

## Account setup

1. Copy `.env.example` to `.env.local` for development. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from the Supabase project's Connect dialog. Use the publishable key. Set these variables in the hosting environment for deployment as well.
2. Set `AUTH_SITE_URL` to the application's origin, `http://localhost:3000` for development and `https://sheneba.ge` for production. In Supabase **Authentication → URL Configuration**, set **Site URL** to the production origin when deploying. Add these development redirect URLs: `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/callback?flow=recovery`. Add their `https://sheneba.ge` equivalents for production.
3. Under **Authentication → Sign In / Providers → Email**, enable email signup and confirmation. Under **Email Templates**, copy `supabase/templates/confirmation.html` into **Confirm signup** and `supabase/templates/recovery.html` into **Reset password**. The templates let users open email links in a different browser from the one that requested the link. The same-browser flow also supports the standard Supabase templates with the callback URLs configured.
4. Set up custom SMTP for public signup under **Authentication → Emails → SMTP Settings**. Supabase's built-in email service only delivers to the project's authorized team addresses. For development with the [local Supabase CLI](https://supabase.com/docs/guides/local-development), run `supabase start`, use its local API URL and publishable key, and open the Mailpit URL in the CLI output to retrieve test emails.

Supabase Auth stores the email and full name on the account and manages passwords, verification, and recovery. The app keeps the session in HTTP-only cookies.

If the Cloud environment routes external requests through a proxy, run `NODE_USE_ENV_PROXY=1 npm run dev -- --port 3000` with Node 24 so the server can connect to the hosted project.

## Enable profiles and published work

For a hosted Supabase project, open **SQL Editor → New query** and run the SQL in `supabase/migrations/20261213000100_member_profiles_and_work.sql` once. The migration creates the member tables, their access policies, and the private image bucket. For a local Supabase project, run `supabase migration up --local` against the running stack, or start a fresh stack with `supabase start`.

Sign in and open **My account** to edit your profile, add projects or posts, and record collaborations. Projects and posts start as drafts unless you choose to publish them. Public projects appear in the Projects gallery. You can also turn on a public profile to share your published projects and posts. Collaboration history is private and can link to any of your recent projects. Older drafts saved in this browser can be imported from the Projects tab. Each project or post supports one optional JPEG, PNG, or WebP cover up to 4 MiB. Cover links issued while a project is public expire within five minutes.

## Pages and interactions

- `/`: hero search with URL parameters, service categories, featured professionals, projects, plans and testimonials.
- `/search`: profession/project/location/budget/rating filters, query search, sorting, pagination, grid/list toggle, favorites, responsive modal filters, static map placeholder.
- `/professional/[id]`: specialist profile, portfolio lightbox, services, certificates, three seeded reviews with rating breakdowns, local review form, contact vCard export and demo chat.
- `/company/[id]`: company profile with leadership/team, partners and the shared profile sections.
- `/projects`: published projects and portfolio examples, with a details page for each published entry.
- `/account` and `/members/[id]`: private account workspace and optional public member profile.
- `/pricing`: plan selection UI.

Georgian is the default language. GE/EN updates all interface copy instantly. Dictionaries live in `locales/ka.json` and `locales/en.json`; bilingual records are in `data/`. Favorites and language preferences persist through `localStorage`. Account profiles, projects, posts and collaboration records persist in Supabase. Chat messages and newly added reviews last only for the current session. Registration, email verification, login, password recovery, and logout run through Supabase Auth. Plan payments are still demonstrated in the UI.

## Validation

```bash
npm run typecheck
npm run build
```

The cloud image includes Python Playwright and `/usr/bin/chromium`. With the app running:

```bash
python scripts/smoke.py
python scripts/extended-smoke.py
```

These checks cover language switching, URL search, favorites, profiles, review creation, chat, lightboxes, the project sign-in prompt, and the mobile filter drawer. Run `python scripts/auth-smoke.py` against the local Supabase stack with the app and Mailpit running to exercise authentication. Run `python scripts/workspace-smoke.py` with `SHENEBA_TEST_SERVICE_KEY` set to the local stack's service-role key to exercise member uploads, publishing, and account isolation. The test defaults to an app at `http://localhost:3000` and Supabase at `http://127.0.0.1:54321`. Screenshots go to ignored `validation/`.

## Backend integration

The `Professional`, `Review` and `Project` types describe the existing directory and portfolio examples. Reviews and chat still need backend validation, storage, and delivery. Paid plans still need payment integration. Review badges and professional statistics are seed data.

The visual structure follows the Sheneba.ge references in the supplied PDF. Photography and initials are substitutes for the reference's photographs and studio logos, so this is not a pixel-identical reproduction.

See `VALIDATION.md` for the completed checks and remaining visual/publication limits.
