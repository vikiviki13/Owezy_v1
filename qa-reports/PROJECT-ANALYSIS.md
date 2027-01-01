# Owezy v1 — Project Analysis (QA pass, 2026-12-28)

Base: `chore/owezy-design-system-a11y-parity` @ `c69b737` (draft PR #3, 59 commits
ahead of `main` `d3a6d93`). Production (Vercel `owezy_v1`,
share-gilt-three.vercel.app) serves `main` v1.1.0 and was not touched.
QA branch: `qa/owezy-full-qa-fixes`, stacked on the chore branch.

## What the app is
Friend expense & repayment tracker ("You Pay, We Remember"): dashboard,
friends/ledgers, equal/custom splits, repayments (both directions), groups,
statements, CSV/JSON/PDF export, WhatsApp sharing, contact import,
spending overview, settings/security centre.

## Architecture
- **Frontend:** React 19 + TypeScript + Vite 8 + Tailwind 4, HashRouter,
  mobile-first PWA (vite-plugin-pwa, `registerType: 'prompt'`), Capacitor 8
  Android/iOS wrapper in `Mobile app/`.
- **State/data:** `src/lib/db.ts` (~1,050 lines) is the single persistence and
  balance-math module. Runtime document in `localStorage`
  (`tab_db_session_v2`), synced as one JSON document per user to Supabase
  `app_data` (RLS `auth.uid() = user_id`), plus a normalized `friends` table
  unique on `(owner_id, whatsapp_e164)` for contact import.
- **Sync:** entity queue (`syncQueue`), conflict resolver with tombstones,
  realtime + migration helpers in `src/services/sync/`.
- **Backend:** Supabase Auth (email/password), Postgres RLS on every table,
  `security` Edge Function (WebAuthn + Argon2id 6-digit PIN app lock, rate
  limiting, step-up proofs, security events/alerts). No custom server.
- **Size:** ~214 files, ~13,800 lines in `src/`, 15 pages, 21 components,
  16 test files / 101 tests at baseline.
- **Deployment:** Vercel (CSP/HSTS/COOP headers in `vercel.json`), Netlify
  config also present. GitHub Actions `quality.yml` (lint/build/test).

## Architectural limits (documented, not rewritten in this pass)
1. Single-JSON-document `app_data` model: every sync ships the whole
   document; shared/collaborative ledgers need normalized tables + membership
   policies.
2. `db.ts` is a god file (storage + friends + expenses + repayments +
   balances + statements). Splitting it is a refactor, not a bug fix.
3. App Lock gates the UI and (once `security_enforcement.sql` is applied)
   the data API; until that owner step runs, a valid Supabase session can
   read `app_data` directly under RLS. See SECURITY-AUDIT.md.

## Update 2027-01-01
Re-based onto `main` @ `d3a6d93` (the 2026-12-28 QA commit was stacked on
draft PR #3's branch `chore/owezy-design-system-a11y-parity` @ `c69b737`,
59 commits ahead of main). Cherry-pick conflicts: workflow file (kept
locally, excluded from connector push — Muse GitHub App cannot write
workflow files), `src/design-system-tokens.css` (PR #3 file; not imported —
the one contrast token the QA CSS needs is defined in `src/index.css`),
favicon/manifest icons (kept main's PNG icons). PR #3 remains open/draft
and unmerged; this branch does not duplicate its design-system work.
Overlap when PR #3 lands: `src/App.tsx`, `src/index.css`, contact import,
and the token names will need a merge pass.
