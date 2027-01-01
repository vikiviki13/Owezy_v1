# Performance Audit (measured)

| Metric | Before (c69b737) | After QA branch |
|---|---|---|
| Main JS chunk | 923.48 kB (gzip 325.59 kB) | 556.43 kB (gzip 164.78 kB) |
| Largest lazy chunk | — (everything eager) | pdfExport 419.08 kB, on demand only |
| Settings chunk | in main | AccountSettingsPages 24.55 kB |
| PWA precache | 13 entries, 2,205.55 KiB | 55 entries, 979.73 KiB |
| Build | pass, >500 kB chunk warning | pass, warning remains for main+pdf chunks |

## Changes
- Route-level `React.lazy` for onboarding, contact import, friend/expense/
  repayment/activity/statement/groups/profile and the whole settings/
  security subtree. Auth, LockScreen, AppLockGuard, SecurityProvider, Home
  and Friends stay eager so the lock decision never waits on a chunk.
- `pdf-lib` is dynamic-imported on PDF export click only (was in the
  settings chunk: 443.70 kB → 24.55 kB + separate lazy pdf chunk).
- Workbox precache excludes `pdfExport-*.js`, 512px install icons and
  `icon.png`; lazy chunks are runtime-cached (CacheFirst) so offline
  navigation still works after first use. Trade-off: a first-ever PDF export
  while offline cannot load pdf-lib — acceptable vs precaching 420 kB for
  every install/update.
- Dropped unused JetBrains Mono webfont (no `font-mono` usage in src).
- Phone normalization extracted to dependency-free `src/lib/phone.ts` so
  share/db no longer pull the Capacitor contacts plugin.

## Remaining
- Main chunk is still >500 kB (React, Supabase, shell, Home/Friends, sync,
  security). Further splitting Home/Friends is possible but risks the lock/
  first-paint path; deferred.
- `public/icon.png` is ~856 kB at 1254×1254, shown at 72px in About;
  resize/compress (binary change, owner can drop in a smaller file).
- No LCP/route timings claimed: no browser run was executed.

## Update 2027-01-01 (measured)
| Metric | main d3a6d93 | QA branch |
|---|---|---|
| Main JS chunk | 912.16 kB / gzip 321.24 kB | 546.79 kB / gzip 161.49 kB |
| PWA precache | 2,195.52 KiB (14 entries) | 968.62 KiB (52 entries) |
| Build time | 2.32 s | 2.40 s |
Route code-splitting from the 2026-12-28 pass is retained on main.
`public/icon.png` is still ~856 kB (shown small); resizing it is a safe
follow-up but binary changes are excluded from the connector push.
