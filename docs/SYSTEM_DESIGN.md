# Digitalis Client Intelligence CRM — System Design

**Version:** 1.2  
**Date:** 17 December 2026  
**Stack:** Next.js 16 (App Router) · Neon PostgreSQL · Drizzle ORM · Auth.js (Credentials/JWT) · Tailwind CSS 4 · Vercel

---

## 1. Purpose

Digitalis CRM is a private client-intelligence workspace with **two isolated branches**:

| Branch | Name | Purpose |
| --- | --- | --- |
| Existing Outreach Schedule | **Client Book** | Historical clients & prospects |
| Net-new discoveries | **Cold Pipeline** | Businesses contacted with no prior relationship |

Branches never share list counts, bid analytics, or relationship charts. Conversion is the only bridge (copy into Client Book; cold row kept with trace).

Primary actors:

| Actor | Role | Capabilities |
| --- | --- | --- |
| Owner / Admin / Editor | `owner` / `admin` / `editor` | Full create, edit, soft-delete, convert |
| Teammate | `viewer` | Read-only browse (both branches) |

---

## 2. High-level architecture

```
Browser
  │  HTTPS
  ▼
Vercel (Next.js App Router)
  ├── Middleware (JWT gate + callback sanitisation)
  ├── Server Components / Server Actions
  ├── Auth.js Credentials provider
  └── Drizzle ORM  ──►  Neon Postgres (serverless / pooled)
```

- **UI:** React Server Components for lists/detail; small client islands for status/date editors and delete confirm.
- **Mutations:** Next.js Server Actions only (no public REST write API).
- **Auth:** Email/password → bcrypt verify → JWT session (12h). Role refreshed from DB every ~5 minutes.
- **Data:** Multi-tenant by `organization_id` on every business table.

---

## 3. Application structure

```
digitalis-crm/
├── src/
│   ├── app/
│   │   ├── (auth)/login/          # Credentials sign-in
│   │   ├── (dashboard)/           # Authenticated CRM surfaces
│   │   │   ├── page.tsx           # Dashboard KPIs
│   │   │   ├── contacts/          # List, detail, create
│   │   │   ├── companies/
│   │   │   ├── addresses/
│   │   │   ├── analytics/
│   │   │   ├── cold-pipeline/     # Cold Pipeline (isolated)
│   │   │   ├── imports/
│   │   │   └── settings/
│   │   └── api/auth/[...nextauth]/
│   ├── actions/                   # Server Actions (writes)
│   ├── components/
│   ├── db/                        # Schema + queries
│   ├── lib/                       # Auth, RBAC, security, cleaning
│   └── middleware.ts
├── scripts/                       # Seed, viewer upsert, functional audit
├── data/                          # Optional local CSV import (gitignored)
├── docs/SYSTEM_DESIGN.md
└── .env.example
```

---

## 4. Data model (core)

| Table | Purpose |
| --- | --- |
| `organizations` | Tenant root (`slug=digitalis`) |
| `users` | Identity + `password_hash` |
| `memberships` | User ↔ org + `role` |
| `companies` | Company records (soft archive) |
| `contacts` | People; `relationship_status`, `first_contact_date`, `last_interaction_at` |
| `addresses` | Structured / raw address + verification status |
| `interactions` | Logged touchpoints |
| `client_notes` | Freeform notes |
| `import_batches` / `import_rows` | Import history |
| `audit_logs` | Reserved for change history |
| `login_attempts` | Rate-limit ledger (email + hashed IP, no passwords) |
| `cold_prospects` | Cold Pipeline businesses (isolated from Client Book); `phone`, `is_favorite`, soft `archived_at` |
| `cold_prospect_notes` | Cold Pipeline notes / interaction history |

**UI animations:** reusable Motion components in `src/components/animations/` (toggle, hold-to-confirm, magnetic button, sliding tabs, skeleton handoff, progress button, origin-aware menu, expandable search, velocity tilt, liquid favourite). Reduced-motion and touch fallbacks included.

**Soft delete:** contacts/companies/cold_prospects set `archived_at`; list queries filter `archived_at IS NULL`.

**Contact Date (Client Book):** `contacts.first_contact_date` from Outreach Schedule only.

**Cold Pipeline statuses:** `On-Hold`, `Invite Sent`, `Unengaged`, `Connected`, `Ghosted`, `Converted`, `Retainer`, `Lost`.

**Conversion:** `convertColdProspect` copies into `companies`/`contacts`, copies notes, sets `converted_at` + FK links, marks cold status `Converted`, does not delete the cold row.

---

## 5. Security design

| Control | Implementation |
| --- | --- |
| SQL injection | Drizzle parameterised queries only; no raw string SQL with user input |
| LIKE injection | Search terms escape `%` / `_` |
| Auth brute force | 8 failures / 15 min per email or IP hash |
| Password storage | bcrypt (cost 12 for new seeds) |
| Timing safety | Dummy bcrypt compare when user missing |
| Open redirects | `safeReturnPath` / `safeCallbackUrl` |
| RBAC writes | `requireEditor()` checks **live** membership in DB |
| RBAC UI | `canEdit(role)` hides mutate controls for viewers |
| IDOR | All queries/mutations scoped by `organization_id` + UUID validation |
| Session | JWT 12h; demotion/removal reflected within 5 minutes |
| Headers | `X-Frame-Options`, `nosniff`, HSTS, Referrer-Policy, Permissions-Policy |
| Secrets | `.env*` gitignored; `.env.example` documents required keys |

Viewer teammate (seeded): `dev.carnot@gmail.com` — role `viewer`.

---

## 6. Key flows

### 6.1 Login

1. Client posts email/password (+ sanitised `callbackUrl`).
2. Server validates email shape, clamps password length, hashes IP.
3. Rate-limit check → bcrypt verify → membership required.
4. JWT issued with `organizationId` + `role`.

### 6.2 Edit contact

1. UI only renders editors when `canEdit(session.role)`.
2. Server Action calls `requireEditor()` (DB role check).
3. Zod validates payload; UUID/org checks; update + revalidate paths.

### 6.3 Soft delete

1. Confirm dialog requires `confirmDelete=yes`.
2. Sets `archived_at`; redirects via `safeReturnPath`.

---

## 7. Testing

### 7.1 Unit tests (`pnpm test`)

Node.js built-in test runner via `tsx --test` (no DB):

| Suite | Coverage |
| --- | --- |
| `src/lib/security.test.ts` | UUID, email, password clamp, IP hash, open-redirect guards, LIKE escape |
| `src/lib/permissions.test.ts` | `canEdit` / `canManage` / `isViewer` matrix |
| `src/lib/clean.test.ts` | Email/domain/name cleaning, status normalisation |

### 7.2 Functional audit (`pnpm test:functional`)

Live Neon checks:

- Owner + viewer memberships and password verify
- Viewer `canEdit === false`
- Shared organization
- Active contact count > 0
- Soft-delete probe (insert → archive → excluded → cleanup)
- Login rate-limit trips after 8 failures
- bcrypt round-trip

Results are written to `test-results/functional-audit.json` (gitignored).

### 7.3 Latest results (16 Dec 2026)

| Suite | Result |
| --- | --- |
| Unit (`pnpm test`) | **15/15 passed** (3 suites) |
| Functional audit | **13/13 passed** (616 active contacts; viewer auth OK) |
| Typecheck (`tsc --noEmit`) | **passed** |
| Production build (`pnpm build`) | **passed** (Next.js 16.5.2 Turbopack) |

Functional checklist detail:

| Check | Status |
| --- | --- |
| Organization `digitalis` exists | PASS |
| Owner membership + `canEdit` | PASS |
| Viewer `dev.carnot@gmail.com` role=viewer | PASS |
| Viewer password authenticates | PASS |
| Viewer `canEdit=false` | PASS |
| Owner/viewer same org | PASS |
| Active contacts loaded | PASS (616) |
| Soft-delete excludes from active queries | PASS |
| Login rate limit after 8 failures | PASS |
| bcrypt verify | PASS |

---

## 8. Repository hygiene

Removed from the parent project folder (not part of the GitHub app repo):

- `plan.txt` (planning notes)
- `CRM_Outreach_System.xlsx` (+ zip + extracted CSV)

App repo (`digitalis-crm`):

- Optional import CSV path: `data/outreach-schedule.csv` (gitignored)
- Seed without CSV only ensures the owner account
- Unused `xlsx` dependency removed
- `.env.example` added; secrets stay local / in Vercel

---

## 9. Deployment — Vercel (go-live checklist)

### 9.1 Prerequisites

1. Neon project with the schema applied (`pnpm db:push` or SQL migrate).
2. Data already seeded in Neon (contacts) **or** place CSV at `data/outreach-schedule.csv` and run `pnpm db:seed:force` locally against production DB once.
3. Viewer account: `pnpm db:seed:viewer` (against the same DB).
4. Strong `AUTH_SECRET` (`openssl rand -base64 32`).

### 9.2 GitHub

1. Create a GitHub repo.
2. From `digitalis-crm/`:

```bash
git add .
git status   # confirm no .env.local / CSV / xlsx
git commit -m "Initial Digitalis CRM release"
git remote add origin <your-github-url
git push -u origin main
```

### 9.3 Vercel project

1. [vercel.com](https://vercel.com) → **Add New Project** → import the GitHub repo.
2. **Root Directory:** leave as repo root (this folder is already the Next app).
3. **Framework Preset:** Next.js (auto-detected).
4. **Install Command:** `pnpm install`
5. **Build Command:** `pnpm build`
6. **Output:** default (`.next`)

### 9.4 Environment variables (Production + Preview)

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string (`?sslmode=require`) |
| `DATABASE_URL_POOLED` | Same pooled URL (optional if identical) |
| `AUTH_SECRET` | Long random secret |
| `AUTH_URL` | `https://<your-vercel-domain>` (update after first deploy if needed) |

Do **not** set seed passwords in Vercel unless you intentionally re-run seed scripts against prod.

### 9.5 Neon + Auth notes for serverless

- Prefer Neon **pooled** URL for Vercel serverless functions.
- After first deploy, open `/login`, sign in as owner, confirm dashboard loads.
- Sign in as `dev.carnot@gmail.com` and confirm edit/delete controls are hidden and writes redirect/fail.

### 9.6 Custom domain (optional)

1. Vercel → Project → **Settings → Domains** → add domain.
2. Update DNS as instructed.
3. Set `AUTH_URL` to the custom `https://` origin and redeploy.

### 9.7 Post-deploy smoke test

- [ ] `/login` loads over HTTPS  
- [ ] Owner can edit a contact status  
- [ ] Viewer cannot see delete / create controls  
- [ ] Analytics page renders charts  
- [ ] Security headers present (devtools → Network → Response Headers)

---

## 10. Local development

```bash
pnpm install
cp .env.example .env.local   # fill Neon + AUTH_SECRET
pnpm db:ensure-login-attempts
pnpm db:seed                 # owner account; import if data/CSV present
pnpm db:seed:viewer
pnpm test
pnpm test:functional
pnpm dev
```

Default local owner (override via env): `owner@digitalis.local` / `SEED_OWNER_PASSWORD`.

---

## 11. Future phases (out of scope for v1)

- Guided CSV/XLSX upload with conflict preview  
- Team invite UI / role management  
- Full audit-log write path on every mutation  
- Email provider / magic-link auth (optional)
