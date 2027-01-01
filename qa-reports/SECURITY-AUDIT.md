# Security Audit (static, non-destructive)

## Verified good
- RLS enabled on every table in `supabase/schema.sql`; policies scoped to
  `auth.uid()`; security tables have RLS with no permissive browser policies
  (Edge Function service role only). Policies are idempotent
  (`drop policy if exists` before each `create policy`).
- No secrets in repo: only `.env.example` (URL + publishable key names);
  service-role key referenced only via Edge Function env. No
  `dangerouslySetInnerHTML`/`eval` in src. CSV formula neutralization and
  export reauthentication already present. CSP/HSTS/COOP/Permissions-Policy
  on Vercel; Netlify headers aligned (per assessment remediation).
- WebAuthn private keys stay on device; PIN Argon2id server-side with atomic
  attempt claiming + rate limiting in schema functions.

## Fixed in this pass
- Sign-out now clears the plaintext runtime financial document + sync queue
  (was only cleared on user switch). Note: Profile sign-out flushes sync
  first; if flush fails the toast warns, and local unsynced edits are then
  discarded with the wipe — privacy chosen over local-only retention.
- Android `allowBackup` true → false (finance app with app lock).
- Dependency in-range updates (see BUG-REPORT QA-H3) + CI audit gate.
- `window.open` WhatsApp/bug-report links now `noopener,noreferrer`.

## Owner steps / deployment verification (cannot verify from repo)
1. Confirm `supabase/schema.sql` current version is applied in production.
2. Confirm `security` Edge Function deployed with exact allowed origins +
   WebAuthn RP ID for share-gilt-three.vercel.app (and any custom domain).
3. Only after 1–2 and lock/unlock/import/recovery/logout/two-user tests:
   run `supabase/security_enforcement.sql` — until then App Lock does not
   block direct Data API reads with a valid session (known SEC-001 boundary).
4. Connect `security_alerts` queue to a monitored channel (SEC-015).
5. Supabase Auth settings: password policy ≥8, leaked-password protection,
   rate limits, redirect allowlist — dashboard-only, unverified here.
6. CI audit result on this PR is the authoritative post-update count
   (local audit endpoint blocked by registry policy).

## Deferred
- M6 offline-unlocked trade-off (see BUG-REPORT).
- Tokens readable by JS (SEC-013): tab-scoped storage already; HttpOnly BFF
  is an architecture change.
- Major upgrades deferred: Capacitor 9, @simplewebauthn/browser 14,
  TypeScript 7, vite-plugin-pwa 2, @types/node 26 — each needs its own
  tested phase. lucide-react 1.34→1.96 and @vitejs/plugin-react 6.4
  (babel peer conflict) also deferred.

## Additional findings from independent security audit (this pass)

- **Schema re-run trap (High, mitigated):** re-running `supabase/schema.sql`
  after `security_enforcement.sql` silently re-grants direct authenticated
  access to `app_data`/`friends`/`security_events`, undoing App Lock
  enforcement. Added a prominent warning + verification query at the top of
  `schema.sql`; enforcement script now also revokes unused
  `user_preferences` and includes the verification query. Owner step: if
  schema.sql is ever re-run live, re-run enforcement immediately and verify
  zero authenticated grants.
- **CSP broke two features (Medium, fixed):** `script-src 'self'` blocked the
  inline boot/theme script (theme flash in prod) — externalized to
  `public/boot.js`. `connect-src` blocked the GitHub release check — added
  `https://api.github.com` in `vercel.json` and `netlify.toml`.
- **`immediately` auto-lock had no server idle expiry (Medium, fixed in Edge
  Function source):** `durationMs('immediately')` returned 0 = unlimited idle
  for 24h. Now 60s. Requires Edge Function redeploy (owner step).
- **Common PINs (Low, fixed in Edge Function source):** blocklist for
  `000000`, `123456`, repeats and patterns. Requires redeploy.
- **WebAuthn challenge consumption race (Low, fixed in source):** consumption
  is now conditional on `used_at is null`. Requires redeploy.
- **Not fixed, documented:** App Lock is a UI gate over plaintext localStorage
  (session tokens included); fail-open offline when lock state unknown
  (M6 trade-off); step-up proof multi-use/purpose reuse; native contact
  import pulls whole address book pre-included; shallow `data/write`
  validation/no optimistic concurrency; no password reset/change/account
  deletion flows; `security_alerts` has no forwarder; no retention cleanup
  for challenges/grants/proofs/events. Deployment state of schema, Edge
  Function, enforcement SQL and Supabase Auth settings is unverified from
  the repo — owner checklist in FINAL-QA-REPORT.

## Update 2027-01-01
- QA27-P0 (cloud wipe on failed read) and QA27-2 (cross-account sync
  resurrection) fixed; see BUG-REPORT.md.
- No `dangerouslySetInnerHTML`/`innerHTML`/`eval` sinks found in `src`;
  no service-role key in frontend (only SQL grants to `service_role`).
- CSP/security headers present in both `vercel.json` and `netlify.toml`
  (script-src 'self', frame-ancestors 'none', Permissions-Policy incl.
  WebAuthn self). Note `camera=()` — no camera feature exists in code.
- Still unverifiable from repo: whether `security_enforcement.sql` was
  applied to the live Supabase project (direct authenticated table grants
  remain until it is). Owner step.
- `npm audit` endpoint blocked by registry policy in this environment;
  dependency updates from 2026-12-28 are in the lockfile; CI audit gate is
  in `.github/workflows/quality.yml` (owner must add via web UI).
