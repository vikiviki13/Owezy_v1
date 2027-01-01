# Fix Implementation Report

See BUG-REPORT.md for per-bug root cause/status. Summary by area:

- **Phone/WhatsApp:** new `src/lib/phone.ts` (normalize/format, hardened),
  `contactImport.ts` re-exports it, `share.ts` builds normalized wa.me URLs,
  `db.ts` stores `whatsapp_e164` on create/update and no longer imports the
  Capacitor contacts plugin transitively.
- **Data/sync:** `db.ts` defensive load, deleteExpense cleanup
  (attachments/assignments/repayment unlink bump+enqueue), archived group
  filter; `syncQueue.markQueueSynced` keeps PENDING.
- **Forms/auth:** sign-in password policy, AddExpense rounding + zero-friend
  guard, RecordRepayment pending filter, Onboarding currency, ContactImport
  re-entrancy + error landing, Statement month clamp, export date ranges,
  PDF wrapping/sanitization, bug-report newlines, install-prompt clearing,
  lock countdown, reauth checking state.
- **UI/a11y:** token aliases, dock contrast, zoom, 44px targets, search
  labels, Friends net-balance display + aria-pressed, catch-all route,
  sync banner role, startup retry, Tab→Owezy branding, manifest icons.
- **Performance:** lazy routes, pdf-lib on demand, precache exclusions +
  runtime cache, dropped unused webfont. Main chunk 923→556 kB,
  precache 2,206→979 KiB.
- **Dependencies/CI/native:** in-range lockfile updates via npm 11
  (npm 10 arborist crashes on this graph), CI triggers for stacked PRs +
  audit gate, Capacitor version sync 1.1.0/code 2, Android allowBackup off.
- **Docs:** BUGS.md / UI_UX_ISSUE.md / project_bugs.md headers reconciled to
  point at qa-reports/; 10 QA documents added.
- **Tests:** `src/lib/qaRegression.test.ts` +9 tests (101 → 115).

No schema/SQL changes in this PR. No new dependencies. No production,
merge, or deploy actions.

## Update 2027-01-01
Commit 1 (cherry-pick of 2026-12-28 QA `51cd8a4` onto main, conflicts
resolved as in PROJECT-ANALYSIS.md): 64 files.
Commit 2 (new fixes): `src/lib/cloudData.ts`, `src/lib/db.ts`,
`src/lib/export/{csvExport,financialSummary,pdfExport}.ts`,
`src/pages/AddExpense.tsx`, `src/services/sync/{conflictResolver,syncManager}.ts`,
new `src/lib/qaRegression2027.test.ts` (8 tests). 9 files.
Excluded from connector push: `.github/workflows/quality.yml` (Muse
GitHub App cannot write workflow files — this caused the Dec 403s).
Owner adds it via GitHub web UI; content is in this branch locally and
in the patch file.
