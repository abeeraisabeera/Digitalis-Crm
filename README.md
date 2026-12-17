# Digitalis Client Intelligence CRM

Private outreach CRM for Digitalis — contacts, companies, addresses, interactions, and analytics. Built with **Next.js 16**, **Neon Postgres**, **Drizzle ORM**, **Auth.js**, and **Tailwind CSS 4**.

Full architecture, security model, test results, and Vercel go-live steps: **[docs/SYSTEM_DESIGN.md](./docs/SYSTEM_DESIGN.md)**.

## Quick start

```bash
pnpm install
cp .env.example .env.local   # set DATABASE_URL + AUTH_SECRET
pnpm db:ensure-login-attempts
pnpm db:seed
pnpm db:seed:viewer
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Accounts

| Role | Email | Notes |
| --- | --- | --- |
| Owner | `SEED_OWNER_EMAIL` (default `owner@digitalis.local`) | Full edit |
| Viewer | `dev.carnot@gmail.com` | Read-only teammate |

Passwords come from `.env.local` / seed scripts — never commit them.

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Local development |
| `pnpm build` / `pnpm start` | Production build |
| `pnpm test` | Unit tests (Node test runner) |
| `pnpm test:functional` | Live DB functional audit |
| `pnpm test:all` | Unit + functional |
| `pnpm db:push` | Push Drizzle schema to Neon |
| `pnpm db:seed` | Ensure owner; import `data/outreach-schedule.csv` if present |
| `pnpm db:seed:viewer` | Upsert view-only teammate |
| `pnpm db:seed:cold` | Import Cold Outreach sheet → Cold Pipeline |
| `pnpm db:ensure-cold` | Create cold_prospects tables if missing |
| `pnpm db:ensure-login-attempts` | Create rate-limit table if missing |
| `pnpm db:studio` | Drizzle Studio |

## Import data

Place an Outreach Schedule CSV at `data/outreach-schedule.csv` (gitignored), then:

```bash
pnpm db:seed:force
```

Spreadsheet / plan files are **not** part of this repo.

## Deploy

See **§9 Deployment — Vercel** in [docs/SYSTEM_DESIGN.md](./docs/SYSTEM_DESIGN.md).
