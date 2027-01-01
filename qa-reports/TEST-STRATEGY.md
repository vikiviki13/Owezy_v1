# Test Strategy

## Executed in this pass (measured, local)
- `npm ci` (Node 24.22.1), `npm run lint` (oxlint), `npx tsc -b`,
  `npm test` (Vitest), `npm run build` (tsc + Vite + PWA), bundle/precache
  measurement, `npm outdated`, local `vite preview` smoke (index/manifest/SW
  HTTP 200).
- Static audits: full re-verification of `project_bugs.md` H/M/L items,
  security/backend review (schema, RLS, Edge Function, storage, exports),
  UI/responsive/a11y/performance code review.
- Regression tests added for every logic fix (`src/lib/qaRegression.test.ts`).

## Not executed — blocked, with reason
- `npm audit` locally: this environment's registry policy returns 403 for the
  audit endpoint. Mitigation: in-range dependency updates applied and an
  audit gate added to CI (production deps = hard gate, full tree = report).
  The 2026-12-10 CI audit reported 19 findings (1 critical, 6 high,
  11 moderate, 1 low) on the pre-update lockfile.
- Authenticated/manual/responsive/browser/device testing: no test account
  exists and production data must not be touched. Exact manual script is in
  FINAL-QA-REPORT.md.
- Supabase schema/Edge Function execution: no local Postgres/Deno and no
  production changes allowed. SQL is file-only in this PR.
- Cross-browser (Chrome/Edge/Firefox/Safari): not available here; not claimed.

## Priority order followed
P0 data-loss/security → P1 broken CRUD/calculations/sync → P2 validation/
navigation/performance → P3 visual/a11y polish. No merge, no deploy:
Vignesh approves each PR separately.

## Update 2027-01-01
Baseline measured on unmodified main before any fix, then re-measured after
re-applying the 2026-12-28 fixes and after the new 2027-01-01 fixes.
Two independent read-only code audits (money/sync; security/UI/config)
plus regression tests for every new fix (`src/lib/qaRegression2027.test.ts`,
8 tests). Still blocked, not claimed: authenticated UI flows (no test
account; production Supabase untouched), real-device/browser matrix (no
headless browser in this environment), live backend/RLS verification,
`npm audit` (registry policy returns 403 for the audit endpoint here; the
CI workflow gate is authoritative once added).
