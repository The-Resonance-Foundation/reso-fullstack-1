# Database

The schema and access rules are the SQL files in `supabase/migrations/`, applied
in filename order. The database records what it has run in `schema_migrations`.

## Apply migrations

1. In the Supabase dashboard, open **Project Settings > Database**. Copy the
   connection string (URI) into `.env.local` as `SUPABASE_DB_URL`, and download
   the CA certificate under **SSL configuration**.
2. Run:

```bash
PGSSLROOTCERT=path/to/supabase-ca.crt npm run db:migrate
```

It lists the files it is about to apply, runs each in its own transaction and
stops at the first failure. The server certificate is always checked, except on a
local database.

To run a single file:

```bash
PGSSLROOTCERT=path/to/supabase-ca.crt node scripts/apply-one-migration.mjs <filename>.sql
```

If a database was set up by pasting SQL into the dashboard, its
`schema_migrations` table may be incomplete. Check it first, or `db:migrate` will
try to run files again.

## Project settings

**Authentication > URL Configuration > Redirect URLs:**

- `http://localhost:3000/auth/confirm`
- `http://localhost:3000/auth/callback`
- `https://theresonancefoundation.org/auth/confirm`
- `https://theresonancefoundation.org/auth/callback`

**PayPal webhook:** register `https://theresonancefoundation.org/api/webhooks/paypal`
for `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.REFUNDED` and
`PAYMENT.CAPTURE.REVERSED`.

## First board member

Sign up on the site, then run this in the SQL Editor with your email:

```sql
INSERT INTO public.user_roles (user_id, chapter_id, role, status)
SELECT id, NULL, 'board_of_director', 'active'
FROM auth.users
WHERE email = 'you@example.com'
ON CONFLICT DO NOTHING;
```

After that, roles and chapters are managed in the portal.

## Existing tutor assignments

To create message threads for assignments made before messaging existed:

```bash
npm run db:backfill-conversations
```
