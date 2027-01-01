# Regression Test Report (measured)

| Check | Before (c69b737) | After QA branch |
|---|---|---|
| npm ci | pass (523 pkgs) | pass (520 pkgs, updated lockfile) |
| Lint (oxlint) | 0 errors, 1 warning, 118 files | 0 errors, 1 warning, 120 files |
| Unit tests | 16 files, 101 pass | 17 files, **115 pass** |
| TypeScript | pass (in build) | pass (`tsc -b` + build) |
| Production build | pass | pass |
| Main chunk | 923.48 kB / gzip 325.59 kB | 556.43 kB / gzip 164.78 kB |
| PWA precache | 2,205.55 KiB | 979.73 KiB |
| npm audit | 19 findings (CI, 2026-12-10, old lockfile) | local endpoint 403-blocked; CI gate added — PR check is authoritative |
| Preview smoke | — | index/manifest/SW HTTP 200 |

One existing test initially failed against the M11 fix
(`markQueueSynced` semantics); semantics adjusted to keep only PENDING
(mid-push) items, clearing SYNCING/FAILED as before. Full suite green after.

## Update 2027-01-01 (measured)
| Check | main d3a6d93 baseline | After 2026-12-28 fixes | Final |
|---|---|---|---|
| npm ci | pass (522 pkgs) | pass (519 pkgs) | pass |
| Lint (oxlint) | 0 errors, 1 warning, 107 files | 0 errors, 1 warning, 111 files | 0 errors, 1 warning, 112 files |
| Unit tests | 16 files, 99 pass | 17 files, 113 pass | 18 files, **121 pass** |
| TypeScript + build | pass | pass | pass |
| Main chunk | 912.16 kB / gzip 321.24 | 546.09 kB / gzip 161.26 | 546.79 kB / gzip 161.49 |
| PWA precache | 2,195.52 KiB | 967.79 KiB | 968.62 KiB |
| npm audit | blocked (registry 403) | blocked | blocked — CI gate authoritative |
| Preview smoke | — | — | /, manifest, sw.js, version.json, boot.js, icon all HTTP 200 |
