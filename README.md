# Florian Gitton Studio — production app

This is a full rebuild of the `Florian Gitton Studio.dc.html` prototype
(under `portfolio/project/` in this handoff) as a real Next.js application:
a public photography portfolio, client booking, private client galleries,
messaging and quotes, and an admin back office — all backed by a real
database and real authentication instead of the prototype's in-memory,
localStorage-only mock.

## Stack

- **Next.js 16** (App Router, Server Components, Server Actions, Turbopack)
- **Postgres (Amazon RDS / Aurora)** via `pg`, chosen specifically to run
  on **AWS Amplify Hosting**, whose SSR compute runs on Lambda with a
  read-only, ephemeral filesystem — a file-based database (SQLite) cannot
  work there. See "Why Postgres, not SQLite" below.
- **S3** for photos uploaded through the admin album manager, for the same
  reason: Lambda's filesystem can't be written to at runtime.
- **Real auth** — passwords hashed with `bcryptjs`, sessions are signed
  JWTs (`jose`) in an httpOnly cookie, verified in `proxy.ts` (Next's
  route-protection layer, formerly called "middleware") for every
  `/client/*` and `/admin/*` request.
- **Tailwind CSS v4** for styling, using the prototype's exact palette,
  spacing and type scale (see `src/app/globals.css`).

## Local development

```bash
npm install
cp .env.example .env.local   # fill in SESSION_SECRET, DATABASE_URL, S3_* (see below)
npm run db:migrate
npm run db:seed
npm run dev
```

You need a Postgres database to point `DATABASE_URL` at locally — the
easiest options are a local `postgres` (Homebrew/apt/Docker) or a free
Neon/Supabase instance. It doesn't have to be the same RDS instance you
deploy against.

Demo accounts (created by `db:seed`):

- Admin: `admin@studio.com` / `admin`
- Client: `client@demo.com` / `demo`

## Deploying to AWS Amplify Hosting

1. **Create the database.** In RDS, create a Postgres instance (or Aurora
   Serverless v2 Postgres). Note the endpoint, port, username, password,
   and database name.
2. **Run the migration once**, from a machine that can reach the
   database (your laptop if the instance is temporarily publicly
   accessible / your IP is allow-listed in its security group, or a
   bastion host / RDS Proxy setup if it's private):
   ```bash
   DATABASE_URL=postgres://user:pass@your-rds-host:5432/dbname npm run db:migrate
   DATABASE_URL=postgres://user:pass@your-rds-host:5432/dbname npm run db:seed   # optional demo data
   ```
   This is **not** run automatically during the Amplify build — Amplify's
   build containers aren't inside your VPC, so they generally can't reach
   a private RDS instance. Treat `db:migrate` as a one-time (or
   per-schema-change) manual step, the same way you'd run a migration
   against any managed database.
3. **Create an S3 bucket** for uploaded photos, and either allow public
   reads on it directly (simplest) or put CloudFront in front of it
   (recommended for anything beyond a demo).
4. **Connect the repo to Amplify Hosting** (Amplify Console → New app →
   host a web app). It will detect `amplify.yml` in the repo root.
5. **Set environment variables** in Amplify Hosting → your app → App
   settings → Environment variables: `SESSION_SECRET`, `DATABASE_URL`,
   `S3_UPLOADS_BUCKET`, `AWS_REGION`, and optionally `DATABASE_SSL`,
   `DATABASE_POOL_MAX`, `S3_PUBLIC_URL_BASE`. See `.env.example` for what
   each one does.
6. **Grant S3 access to the compute role.** Amplify's SSR compute needs
   permission to `PutObject` on your uploads bucket — attach that policy
   to the service role Amplify Hosting uses for this app (Amplify Console
   → App settings → General → the IAM role listed there), rather than
   putting long-lived AWS access keys in environment variables.
7. **If RDS is in a private subnet** (recommended), you'll need to enable
   VPC access for Amplify's compute so it can reach it — see AWS's
   "Configure VPC connectivity" guide for Amplify Hosting compute. This is
   the main piece of AWS console configuration this repo can't do for you.
8. Push to the connected branch — Amplify builds and deploys automatically
   from here on.

### Why Postgres, not SQLite

The first version of this rebuild used Node's built-in `node:sqlite`
against a file on disk — simple, zero-dependency, and fine on a normal
server or on Vercel-style hosting with a writable filesystem. Amplify
Hosting's SSR compute, however, runs Next.js on AWS Lambda: the
filesystem is **read-only outside `/tmp`, and `/tmp` doesn't persist
between invocations**. A file-based database can't survive that — every
write, and even the first `CREATE TABLE`, fails immediately. Swapping the
data layer for a real network database (Postgres on RDS/Aurora) is the
fix; the repository layer in `src/lib/data/*.ts` is the only place that
had to change.

## Project layout

- `src/app/` — routes (public site, `/login`, `/register`, `/client/*`, `/admin/*`)
- `src/components/` — UI, grouped by area (`ui/`, `portfolio/`, `auth/`, `chat/`, `quotes/`, `admin/`)
- `src/lib/data/` — the data-access layer (one file per table, all async, all Postgres via `pg`)
- `src/lib/actions/` — Server Actions (the real equivalent of the prototype's
  in-memory mutators like `book()`, `saveQuote()`, `sendMessage()`)
- `src/lib/auth/` — session signing/verification + server-side session helpers
- `src/lib/storage/s3.ts` — uploads photos to S3
- `src/lib/schema.sql` — the Postgres schema
- `scripts/` — `migrate.ts`, `seed.ts`, `reset.ts` (run against whatever `DATABASE_URL` points at)
- `amplify.yml` — Amplify Hosting build spec

## What changed vs. the prototype, and why

- **Real backend.** Every entity (albums, photos, appointments, messages,
  quotes, favorites, accounts) lives in Postgres and is mutated through
  Server Actions, not `localStorage`.
- **Real auth.** The prototype's "JWT" was an unsigned, forgeable base64
  blob and passwords were compared in plaintext. This app hashes passwords
  with bcrypt and signs sessions with HS256; a tampered cookie is rejected.
- **Route guards run on the server.** `proxy.ts` redirects unauthenticated
  or wrong-role requests to `/login` before any page code runs, instead of
  the prototype's client-side hash-router check.
- **The public `/album/[id]` route now only serves public albums** (404s on
  a private one). The prototype's client-side router didn't filter by
  visibility for that route — private galleries already have their own
  dedicated, access-controlled route (`/client/gallery/[id]`), so this is a
  deliberate tightening, not a feature removal.
- **Photo uploads go to S3**, not local disk — required for Amplify's
  Lambda-based compute, and the right call for any serverless host.

## Known limitations / good next steps

- RDS connections are finite; under real concurrent traffic, put
  **RDS Proxy** in front instead of relying on each Lambda container's
  small local pool (`DATABASE_POOL_MAX`).
- No transactional email (booking confirmations, quote notifications) yet —
  hook a provider like Amazon SES or Resend into the relevant Server Actions.
- S3 uploads use a public-read object ACL for simplicity. For anything
  beyond a demo, put CloudFront in front of the bucket and drop the ACL in
  favor of a bucket policy scoped to the distribution.
