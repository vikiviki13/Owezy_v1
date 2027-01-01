# Bug Report — re-verification of project_bugs.md + new findings (2026-12-28)

Base `c69b737`. Status after this QA branch. Regression tests:
`src/lib/qaRegression.test.ts` (9 tests) unless noted.

## High
| ID | Bug | Status |
|---|---|---|
| H5 | WhatsApp wa.me missing +91 for hand-added friends | **Fixed** — `buildWhatsAppChatUrl` normalizes via new `src/lib/phone.ts`; unusable numbers fall back to picker; `createFriend`/`updateFriend` now store `whatsapp_e164` |
| H9 | Contact import double-tap duplicates | **Fixed** — in-flight ref guard in `runImport` |
| H10 | Archived group members silently in splits | **Fixed** — `getGroupMembers` excludes archived |
| QA-H1 | Undefined `--color-primary-action*`/`--color-primary-text` tokens: desktop active nav white-on-transparent | **Fixed** — aliases in design-system-tokens.css |
| QA-H2 | Sign-out left plaintext financial dataset in localStorage (M5) | **Fixed** — sign-out transition clears runtime DB + sync queue |
| QA-H3 | Dependency audit 19 findings (1 critical, 6 high) on old lockfile | **Mitigated** — in-range updates applied (151 packages incl. tar 7.5.22→8.2.3, vite 8.2.2→8.4.6, supabase 2.112→2.121, capacitor 8.5→8.7, react-router 7.18.8); audit gate added to CI. Local `npm audit` blocked by registry policy — CI must confirm final count |
| H1–H4, H8 | P0 money/sync bugs from Sep audit | Already fixed pre-QA (verified in code + existing tests) |
| H6, H7 | Update-check owner/semver; PWA auto-reload | Already fixed pre-QA (semver compare, `registerType:'prompt'`) |

## Medium
| ID | Bug | Status |
|---|---|---|
| M1 | deleteExpense unlinks repayments without bump/enqueue | **Fixed** + regression test |
| M2 | Orphan attachments/assignments survive deleteExpense | **Fixed** (attachments + expenseItemAssignments removed) |
| M3 | 8-char password policy blocks sign-in | **Fixed** — policy applies to sign-up only |
| M4 | Export "Last month" IST off-by-one | **Fixed** — local `dateToIso` instead of `toISOString` |
| M5 | Sign-out privacy gap | **Fixed** (QA-H2) |
| M6 | Offline first launch, no cached lock flag → unlocked | **Deferred (accepted trade-off)** — fail-closed would lock out users who never enabled App Lock; cached-enabled users still lock offline. Revisit if lock becomes default-on |
| M7 | runImport rejection → stuck spinner | **Fixed** — try/catch lands on result screen with per-contact failure |
| M8 | PDF truncates at 120 chars; emoji/₹ can crash Helvetica | **Fixed** — width-based wrapping + WinAnsi sanitization |
| M9 | normalizePhone accepts `0987654321`, `+91 0…` | **Fixed** + tests |
| M10 | GitHub notification owner mismatch | Already fixed (`vikiviki13`) |
| M11 | markQueueSynced wipes mid-push enqueues | **Fixed** — only PENDING survives + regression test |
| M12 | Import chunk ambiguous failure → duplicate retry | **Partially mitigated** — server unique `(owner_id, whatsapp_e164)` + client dedupe by number make retry idempotent for confirmed rows; ambiguous-response UX unchanged, documented |
| QA-M1 | No route code-splitting; 923 kB main chunk | **Fixed** — 556 kB main, lazy routes, pdf on demand |
| QA-M2 | Pinch-zoom disabled | **Fixed** |
| QA-M3 | CI never ran for stacked PRs (base=chore) or main pushes; no audit | **Fixed** — triggers widened, audit steps added, `--passWithNoTests` removed |
| QA-M4 | Native version drift (1.0/1 vs web 1.1.0), Android allowBackup=true | **Fixed** — 1.1.0 / code 2 both platforms, allowBackup=false |
| QA-M5 | Lockfile mixed registry provenance (71 npmmirror URLs) | **Improved** — updated lockfile has 34; remaining entries are integrity-pinned. Full standardization needs a lockfile regeneration on a machine where npm install works (npm 10 arborist crashes on this graph; npm 11 used for the update) |

## Low
Fixed: L1/L2 custom-split rounding (rounded shares compared+persisted,
total rounded), L3 zero-friend "for_friend" expense blocked in canSave,
L4 Statement 3-months clamp (`shiftIsoMonths` + tests), L5 settled expenses
removed from specific-repayment list, L6 Friends shows net balance with
"You owe/Owes you" and correct tabs, L7 bug-report literal `\n`, L8 lock
countdown freshness, L9 already fixed (update race checks), L10 install
prompt cleared after use, L12 load() survives missing profile/sections,
L13 reauth checking state, L16 onboarding no longer resets currency to INR,
L18 vitest excludes `.kilo/**` (already).
Already fixed: L14 toast timers (ref-based), L15 SecurityProvider effect
deps include cached flag (double-run bounded).
Deferred: L11 "App protection is off" label for WebAuthn-only lock
(copy change needs product wording), L17 export number-format preference
(CSV/PDF hard-code en-IN; plumbing preference through export bundle is a
small feature, not a bug fix).

## New issues found, deferred with root cause
- `db.ts` god file + single-JSON-document model (architecture, see
  PROJECT-ANALYSIS.md).
- Capacitor splash/status-bar plugins installed, never imported; native
  theme sync unverified without a device.
- `public/icon.png` ~856 kB shown at 72px.
- Auth/Onboarding decorative mockups not `aria-hidden` (needs browser check
  that blocks contain no interactive elements).

## New critical findings from independent verification (fixed in this pass)

| ID | Severity | Bug | Fix |
|---|---|---|---|
| N1 | Critical | Purchase-time contribution double-counted: share ₹500 + friend paid ₹600 + owner share ₹500 reported "you owe ₹500" instead of ₹100, in balance, ledger, statement and export | New shared `src/lib/balanceMath.ts` allocates each contribution once (surplus/deficit proportional allocation); used by `calculateFriendBalance`, `friendLedger`, spending summary and export `financialSummary` |
| N2 | Critical | Paying friend who was not a participant appeared in ledger but not balance/export, and repayment to them was rejected | Balance/ledger/export/history now include payer-only expenses |
| N3 | Critical | Sync child reconciliation checked every child against expense IDs, deleting all group members and expense-item assignments on every merge | Parent IDs taken from each relation's own parent table; regression test added |
| N4 | Critical | Sign-out left runtime DB; next account could adopt/upload previous account's document | Sign-out/user-switch clears sensitive local data (see SECURITY-AUDIT); owner-binding of the runtime key remains a follow-up |
| N5 | High | `needsPush` missed deletion-only/subset changes and newer tombstone timestamps, so deletions might never reach cloud | `differsFromCloud` also detects cloud records missing from merged doc; tombstone comparison uses `deletedAt` |
| N6 | High | Mutation/realtime/manual sync during an in-flight push was dropped with its debounce timer; tombstone-stripping push fallback reported success while deletions never propagated | Trailing-sync dirty flag; stripping fallback removed (sync error surfaces instead — deploy current Edge Function before this frontend) |
| H4-residual | High | Participant `pending_amount` was gross share, so contributors stayed "partial" forever after repaying the net amount | `pending_amount` is now net owed; legacy stored values clamped on load; regression test added |
| H7-residual | Medium | Unconditional `controllerchange → reload` lost form state when another tab activated the new service worker | Reload only when this tab applied the update |
| H1/H2/H8-residual | Medium | Export per-friend totals could double-count; clear-friend left stale aggregates; tombstone retention 30 days can resurrect deletions from long-offline devices | Export now uses the shared allocation helper; aggregate recompute on clear and longer tombstone retention documented as follow-ups, not silently changed |

## New findings 2027-01-01 (independent audit, beyond the 2026-12-28 patch)
| ID | Severity | Bug | Status |
|---|---|---|---|
| QA27-P0 | Critical | Failed startup cloud-read + no cache created an empty doc and pushed it over the real cloud document (data loss) | **Fixed** — fail closed offline; seed only passed on successful read |
| QA27-1 | High | `needsPush` permanently true after jsonb key reordering → self-triggering sync loop until write rate limit | **Fixed** — canonical key-sorted comparison + test |
| QA27-2 | High | In-flight sync survived sign-out/user switch; could resurrect previous account's doc or drop new user's sync | **Fixed** — generation guard in syncManager |
| QA27-3 | High | `dedupeFriendsByNumber` didn't repoint payment contributions/`payer_friend_id` | **Fixed** + test |
| QA27-4 | High | Over-repayment credit clamped in balance but shown in ledger/export; deleted-expense repayment silently absorbed, double payment accepted | **Fixed** — credit in balance, repayment capped by outstanding leg + test |
| QA27-5 | Medium | Clear-history missed payer-only expenses (ghost balance) | **Fixed** for payer-only/no-other-participant case + test; shared-expense contribution stripping deferred (changes other members' positions; needs product decision) |
| QA27-6 | Medium | `netPersonalSpending` double-subtracted friend-paid share (₹0 vs ₹500 by payer) | **Fixed** + test |
| QA27-7 | Medium | Group balance summed members' overall pending (non-group debts included, owner-owes ignored) | **Fixed** — scoped to group expenses + test |
| QA27-8 | Medium | Export summary included archived friends (totals didn't foot); CSV/PDF printed gross leg instead of net | **Fixed** + test |
| QA27-9 | Medium | WhatsApp expense message always claimed "I paid <share>" even when friend paid | **Fixed** — only friends who owe, for the amount owed |
| QA27-D1 | Medium | Export friend balance ignores opening balance for partial date ranges | Deferred — range semantics need product decision (activity-in-range vs as-of-end) |
| QA27-D2 | Medium | Concurrent repayments on two devices leave stale participant pending after merge | Mitigated by QA27-4 repayment cap; deterministic participant recompute after merge deferred |

## Second audit 2027-01-01 (security/UI/config) — additional fixes in PR #4
| ID | Severity | Bug | Status |
|---|---|---|---|
| QA27-P0b | Critical | Previous account's runtime cache could be adopted/merged/pushed by a different account signing in on same device | **Fixed** — owner-bound cache with quarantine/restore + test; sync queue cleared on user switch |
| QA27-10 | High | Legacy 6–7-char passwords still blocked by unconditional `minLength={8}` | **Fixed** |
| QA27-11 | High | PIN change/recovery/device removal didn't revoke existing unlock grants | **Fixed** in Edge Function (revoke all, then fresh grant where issued) |
| QA27-12 | High | No error boundary; lazy-chunk failure = blank screen; startup error had no sign-out | **Fixed** — ErrorBoundary + Sign Out |
| QA27-13 | Medium | `persist()` localStorage quota throw uncaught | **Fixed** — guarded, surfaces via sync banner |
| QA27-14 | Medium | CSP `connect-src` blocked avatar-shrink `fetch(dataUrl)` | **Fixed** — manual base64 decode |
| QA27-15 | Medium | No cache headers for sw.js/index/version/manifest | **Fixed** both hosts |
| QA27-16 | Medium | Muted-text contrast 2.42:1, white-on-primary 3.77:1; iOS input zoom | **Fixed** tokens darkened; 16px inputs on coarse pointers |

Deferred (documented, need product/owner decisions or larger work):
legal links 404 (`/privacy` `/terms` `/licenses`), fake Send Feedback /
permission / attachment controls, bug-report screenshot discarded,
notification/reminder prefs with no scheduler, modal focus trapping,
aria-pressed on choice buttons, PinPad keyboard support, back-button
deep-link fallback, unbounded text fields vs 2 MB doc limit (partially
mitigated by quota guard), edge-function hardening items (`lock/revoke-all`
proof, status metadata while locked, fresh-grant for auto-lock/rename,
common-PIN verify blocklist, reauth session revocation, ensureProfile
race, friends/delete error swallowing), realtime publication vs
enforcement, Capacitor FLAG_SECURE/FileProvider/logging, CI action SHA
pinning + Dependabot.
