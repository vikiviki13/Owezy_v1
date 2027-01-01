# Test Cases (executed unless marked BLOCKED)

Automated suite: Vitest, 17 files. Baseline 101 tests → **115 tests, all pass**.
New regression file `src/lib/qaRegression.test.ts` (9 tests).

| ID | Module | Scenario | Expected | Actual | Status |
|---|---|---|---|---|---|
| TC-01 | Phone/WhatsApp | Hand-added friend `98765 43210` share link | wa.me/919876543210 | as expected | PASS |
| TC-02 | Phone | `0987654321`, `+91 09876543210` | rejected | rejected | PASS |
| TC-03 | Friends | createFriend with local number | whatsapp_e164 stored | +919876543210 | PASS |
| TC-04 | Dates | 31 May −3 months | 28 Feb (29 leap) | clamped | PASS |
| TC-05 | Sync queue | enqueue during push, then mark synced | mid-push item survives PENDING | survives | PASS |
| TC-06 | Expenses | delete expense with repayment | repayment kept, unlinked, bumped, queued | as expected | PASS |
| TC-07 | Groups | archived member in group preset | excluded | excluded | PASS |
| TC-08 | Storage | stored doc `{rev:3}` only | loads, empty friends | loads | PASS |
| TC-09 | Money math (existing suite) | splits, repayments both directions, statements, export summary, spending | derived balances correct | 101 baseline tests pass | PASS |
| TC-10 | Security (existing suite) | PIN policy, export security, security contract | policy enforced | pass | PASS |
| TC-11 | Build | tsc + vite + PWA | builds, precache generated | pass, 979 KiB precache | PASS |
| TC-12 | Lint | oxlint 120 files | 0 errors | 0 errors, 1 warning (SecurityPages long file) | PASS |
| TC-13 | Preview smoke | vite preview index/manifest/SW | HTTP 200, manifest icons listed | 200/200/200 | PASS |
| TC-14 | Auth flows | sign-in/up, onboarding, lock/unlock, PIN, WebAuthn | — | no test account | BLOCKED |
| TC-15 | CRUD UI | add expense/friend/repayment/group in browser | — | no test account/browser | BLOCKED |
| TC-16 | Responsive | 360/390/430/768/1024/1280/1440/1920, light+dark | — | static audit only | BLOCKED |
| TC-17 | Cross-browser | Chrome/Edge/Firefox/Safari | — | not available | BLOCKED |
| TC-18 | Backend/DB | schema + Edge Function on live Supabase | — | prod changes not authorized | BLOCKED |
| TC-19 | Dependency audit | npm audit | counts before/after | local endpoint 403; CI gate added | BLOCKED (CI) |
| TC-20 | Native | Capacitor Android/iOS build, contacts permission | — | no device/toolchain run | BLOCKED |

## Update 2027-01-01 — new cases (all automated, passing)
| ID | Scenario | Expected | Status |
|---|---|---|---|
| QA27-1 | Cloud doc round-trips through Postgres jsonb key reordering | `needsPush=false`, no sync loop | Pass |
| QA27-2 | Expense repaid then deleted | Balance shows ₹500 credit owed back; new expense covered by credit; further repayment rejected | Pass |
| QA27-3 | Group member owes money on a non-group expense | Group balance 0; group expense counted | Pass |
| QA27-4 | Friend paid full bill, owner share ₹500 | Net personal spending ₹500 (payer-independent) | Pass |
| QA27-5 | Duplicate friend records, loser paid ₹1,000 | Survivor keeps ₹400 iOwe credit after dedupe | Pass |
| QA27-6 | Clear history with payer-only expense | No ghost balance afterwards | Pass |
| QA27-7 | Archived friend owes ₹300, active owes ₹500 | Export summary friendsOweMe = ₹500 (foots with rows) | Pass |
| QA27-8 | Startup cloud read fails, no cache | App fails closed with offline error; empty doc never pushed (code fix + review; no live backend to exercise) | Fixed, blocked live |
