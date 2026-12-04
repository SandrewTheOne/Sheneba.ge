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

Stop the dev server before running a production build. Both use `.next`. The marketplace pages can run without a backend. Account features require the Supabase settings below. All images are served from `public/images`.

## Account setup

1. Copy `.env.example` to `.env.local` for development. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from the Supabase project's Connect dialog. Use the publishable key. Set these variables in the hosting environment for deployment as well.
2. Set `AUTH_SITE_URL` to the application's origin, `http://localhost:3000` for development and `https://sheneba.ge` for production. In Supabase **Authentication → URL Configuration**, set **Site URL** to the production origin when deploying. Add these development redirect URLs: `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/callback?flow=recovery`. Add their `https://sheneba.ge` equivalents for production.
3. Under **Authentication → Sign In / Providers → Email**, enable email signup and confirmation. Under **Email Templates**, copy `supabase/templates/confirmation.html` into **Confirm signup** and `supabase/templates/recovery.html` into **Reset password**. The templates let users open email links in a different browser from the one that requested the link. The same-browser flow also supports the standard Supabase templates with the callback URLs configured.
4. Set up custom SMTP for public signup under **Authentication → Emails → SMTP Settings**. Supabase's built-in email service only delivers to the project's authorized team addresses. For development with the [local Supabase CLI](https://supabase.com/docs/guides/local-development), run `supabase start`, use its local API URL and publishable key, and open the Mailpit URL in the CLI output to retrieve test emails.

Supabase Auth stores the email and full name on the account and manages passwords, verification, and recovery. The app keeps the session in HTTP-only cookies. Account setup uses Supabase Auth's managed schema and requires no app database migration.

If the Cloud environment routes external requests through a proxy, run `NODE_USE_ENV_PROXY=1 npm run dev -- --port 3000` with Node 24 so the server can connect to the hosted project.

## Pages and interactions

- `/`: hero search with URL parameters, service categories, featured professionals, projects, plans and testimonials.
- `/search`: profession/project/location/budget/rating filters, query search, sorting, pagination, grid/list toggle, favorites, responsive modal filters, static map placeholder.
- `/professional/[id]`: specialist profile, portfolio lightbox, services, certificates, three seeded reviews with rating breakdowns, local review form, contact vCard export and demo chat.
- `/company/[id]`: company profile with leadership/team, partners and the shared profile sections.
- `/projects` and `/pricing`: complete project gallery and plan selection UI.

Georgian is the default language. GE/EN updates all interface copy instantly. Dictionaries live in `locales/ka.json` and `locales/en.json`; bilingual records are in `data/`. Favorites and language preferences persist through `localStorage`. Posted projects are stored under `sheneba-projects`; chat messages and newly added reviews last only for the current session. Registration, email verification, login, password recovery, and logout run through Supabase Auth. Plan payments are still demonstrated in the UI.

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

These checks cover language switching, URL search, favorites, profiles, review creation, chat, lightboxes, local project saving and the mobile filter drawer. For the complete authentication flow, run `python scripts/auth-smoke.py` against the local Supabase stack with the app and Mailpit running. Screenshots go to ignored `validation/`.

## Backend integration

The `Professional`, `Review` and `Project` types are response contracts for future backend adapters. Projects, reviews and chat still need backend validation, storage, and delivery. Paid plans still need payment integration. Review badges and professional statistics are seed data.

The visual structure follows the Sheneba.ge references in the supplied PDF. Photography and initials are substitutes for the reference's photographs and studio logos, so this is not a pixel-identical reproduction.

See `VALIDATION.md` for the completed checks and remaining visual/publication limits.
