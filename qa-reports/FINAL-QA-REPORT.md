# Final QA Report — Owezy v1 (2026-12-28)

Base: `chore/owezy-design-system-a11y-parity` @ `c69b737` (draft PR #3).
QA branch: `qa/owezy-full-qa-fixes` (stacked PR against the chore branch).
Production untouched; nothing merged or deployed.

## Counts
- Modules analyzed: frontend (15 pages/21 components), db/sync/export/
  security libs, Supabase schema + Edge Function, Capacitor wrapper,
  CI/Vercel/Netlify config, dependencies.
- Test cases: 20 tracked (TEST-CASES.md); automated suite 115 tests.
- Passed: 115/115 unit tests, lint 0 errors, tsc, production build,
  preview smoke. Blocked: authenticated UI, responsive/browser/device,
  live backend, local npm audit (see TEST-STRATEGY.md).
- Bugs: re-verified H5/H9/H10, M1–M12, L1–L18 plus new QA findings.
  Fixed: all High items, 10/12 Medium (M6 deferred trade-off, M12
  mitigated), 14 Low. Deferred with root cause in BUG-REPORT.md.

## Headline results
- Main chunk 923→556 kB (gzip 326→165 kB); precache 2,206→979 KiB.
- Desktop nav invisible-token bug, sign-out privacy gap, WhatsApp +91,
  contact-import duplicates, archived-member splits, sync-queue wipe,
  IST export dates, PDF truncation — all fixed with regression tests.
- Dependencies updated in-range; CI now runs on stacked PRs with an audit
  gate (production = hard gate). Post-update audit count must be read from
  the PR check (local audit endpoint is policy-blocked here).

## Merge order (owner decision)
1. Review/merge this QA PR into `chore/owezy-design-system-a11y-parity`.
2. Then review/merge PR #3 into `main` (that deploys to production).
Do not merge this branch directly to main.

## Owner steps before/after merge
- Read CI audit result; decide on deferred majors (Capacitor 9,
  SimpleWebAuthn 14, TypeScript 7, vite-plugin-pwa 2, lucide 1.96).
- Supabase: confirm schema + Edge Function deployment, then
  `security_enforcement.sql` only after lock/import/recovery/logout/
  two-user tests; connect `security_alerts` monitoring; Auth dashboard
  policy/rate-limit/redirect checks.
- Manual test script (10 min, test account, not prod data):
  sign in → add friend by hand (10-digit number) → add expense → WhatsApp
  share opens correct chat → record repayment → statement last-month range
  → export CSV/PDF → contact import double-tap → group with archived member
  → sign out, confirm next sign-in shows no previous data → desktop width
  check active nav visible → pinch-zoom works → offline reload after
  install → dark/light both.
- Consider a proper production domain (current: share-gilt-three.vercel.app)
  and closing stale draft PR #1.

## Quality assessment
The app was already well-built (RLS, app lock, sync tombstones, design
tokens, 101 tests). The QA pass closed the correctness/privacy/perf gaps
that remained and made CI actually gate stacked work. Remaining risk is
concentrated in unverified live deployment state (Supabase enforcement,
audit count, authenticated flows), not in the code reviewed here.

## Update 2027-01-01
Base: `main` @ `d3a6d93`. Branch: `qa/owezy-qa-fixes-20270101`
(the older remote `qa/owezy-full-qa-fixes` points at PR #3's head and
was left untouched). Production untouched; nothing merged or deployed.
- Baseline main: lint 0 errors/1 warning, tests 99/99, build pass,
  main chunk 912 kB.
- Final: lint 0 errors/1 warning, tests **122/122** (18 files), build
  pass, main chunk 547 kB (gzip 161 kB), precache 969 KiB.
- Bugs: 2026-12-28 set re-applied and re-verified on main, plus new
  1 Critical + 4 High + 5 Medium fixed (BUG-REPORT.md QA27-*), 2 Medium
  deferred with root cause.
- Blocked/not exercised: authenticated UI (no test account), browser/
  device matrix, live Supabase/RLS, npm audit endpoint.
- Owner steps: add `.github/workflows/quality.yml` via web UI; confirm
  `security_enforcement.sql` applied in live Supabase; deploy current
  Edge Function before/with this frontend (sync tombstone behaviour);
  review/merge PR; visual check after deploy.
