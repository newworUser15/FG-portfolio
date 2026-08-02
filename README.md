# Florian Gitton Studio — production app

This is a full rebuild of the `Florian Gitton Studio.dc.html` prototype
(under `portfolio/project/` in this handoff) as a real Next.js application:
a public photography portfolio, client booking, private client galleries,
messaging and quotes, and an admin back office — all backed by a real
database and real authentication instead of the prototype's in-memory,
localStorage-only mock.

## Stack

- **Next.js 16** (App Router, Server Components, Server Actions, Turbopack)
- **SQLite via `node:sqlite`** — Node's built-in SQLite module (Node 22+).
  No native addon to compile, no external DB to provision.
- **Real auth** — passwords hashed with `bcryptjs`, sessions are signed
  JWTs (`jose`) in an httpOnly cookie, verified in `proxy.ts` (Next's
  route-protection layer, formerly called "middleware") for every
  `/client/*` and `/admin/*` request.
- **Tailwind CSS v4** for styling, using the prototype's exact palette,
  spacing and type scale (see `src/app/globals.css`).

## Getting started

```bash
npm install
cp .env.example .env.local   # then edit SESSION_SECRET (see comment in the file)
npm run db:migrate
npm run db:seed
npm run dev
```

Then open http://localhost:3000.

Demo accounts (created by `db:seed`):

- Admin: `admin@studio.com` / `admin`
- Client: `client@demo.com` / `demo`

## Project layout

- `src/app/` — routes (public site, `/login`, `/register`, `/client/*`, `/admin/*`)
- `src/components/` — UI, grouped by area (`ui/`, `portfolio/`, `auth/`, `chat/`, `quotes/`, `admin/`)
- `src/lib/data/` — the data-access layer (one file per table)
- `src/lib/actions/` — Server Actions (the real equivalent of the prototype's
  in-memory mutators like `book()`, `saveQuote()`, `sendMessage()`)
- `src/lib/auth/` — session signing/verification + server-side session helpers
- `src/lib/schema.sql` — the SQLite schema
- `scripts/` — `migrate.ts`, `seed.ts`, `reset.ts`
- `data/app.db` — the SQLite database file (gitignored)
- `public/uploads/` — photos uploaded through the admin album manager (gitignored)

## What changed vs. the prototype, and why

- **Real backend.** Every entity (albums, photos, appointments, messages,
  quotes, favorites, accounts) lives in SQLite and is mutated through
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
- **Photo uploads are persisted to disk** (`public/uploads/`) instead of
  being kept as base64 data URLs in memory.

## Known limitations / good next steps

- File uploads are stored on local disk, which doesn't survive a serverless
  deploy (Vercel, etc.) — swap `uploadPhotosAction` for an object-storage
  provider (S3, R2, Vercel Blob) before deploying there.
- `node:sqlite` is still an experimental Node API. For very high write
  concurrency, swapping the DB layer for Postgres (Neon/Supabase) or
  `better-sqlite3` behind the same `src/lib/data/*` functions is a small,
  contained change since all queries are isolated there.
- No transactional email (booking confirmations, quote notifications) yet —
  hook a provider like Resend into the relevant Server Actions.
