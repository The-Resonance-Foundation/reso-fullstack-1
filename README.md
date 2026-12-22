# The Resonance Foundation

The public website and member portal of a student-led nonprofit that offers free
music lessons. Next.js, React, Tailwind, Supabase, Resend and PayPal, hosted on
Vercel.

## Set up

Needs Node 20.9 or later and a Supabase project.

```bash
npm install
```

Put the variables below in `.env.local`, then set up the database as described in
[supabase/README.md](supabase/README.md).

## Environment variables

Needed to run:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `NEXT_PUBLIC_SITE_URL` (`http://localhost:3000` for local work)

Email:

- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL` (a sender on a domain verified in Resend)

Spam check on public forms and sign-up (off when unset):

- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET_KEY`

Donations:

- `NEXT_PUBLIC_PAYPAL_URL` (overrides the link in `content/links.json`)
- `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`
- `PAYPAL_API_BASE` (set `https://api-m.paypal.com` in production; the sandbox when unset locally)
- `PAYPAL_SKIP_VERIFY` (local testing only; deployments ignore it)

Other:

- `CRON_SECRET` (protects the daily reminder job in `vercel.json`)
- `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` (error reporting)
- `SUPABASE_DB_URL`, `PGSSLROOTCERT` (migration scripts only)

## Run

```bash
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the build
```

## Check

```bash
npm test
npm run lint
npx tsc --noEmit
```

## Folders

| Folder | What is in it |
|---|---|
| `app/` | Pages, server actions and API routes: `(site)` public, `(auth)` sign-in, `(portal)` members |
| `components/` | React components: `site/` public, `auth/` sign-in, `portal/` members, `forms/` form helpers, `ui/` basics |
| `content/` | Public website copy, as JSON |
| `lib/` | Server logic: `data/` reads, `auth/` permissions, `validations/` form rules, `email/`, `format/` dates and numbers, and a folder per feature |
| `types/` | Shared TypeScript types |
| `public/` | Images and icons |
| `supabase/` | Database migrations |
| `scripts/` | Migrations and backfill; `scripts/dev/` has test data and maintenance tools |
| `docs/` | Member handbooks and role guides (PDF and source) |

The scripts in `scripts/dev/` talk to whatever project `.env.local` points at.
Read the comment at the top of one before running it. `launch-reset.mjs` deletes
data.
