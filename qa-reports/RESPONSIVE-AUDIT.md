# Responsive / UI / Accessibility Audit (static, code-level)

No browser/device/viewport testing was executed (no test account); items
below are code-verified. Manual viewport script is in FINAL-QA-REPORT.md.

## Fixed
- **Undefined design tokens (visible desktop bug):** `--color-primary-action`,
  `-hover`, `-foreground` and `--color-primary-text` were used in Shell/
  Toast/index.css but defined nowhere — desktop active nav was white text on
  transparent. Aliases added in `design-system-tokens.css`.
- **Pinch-zoom disabled:** removed `maximum-scale=1` from viewport meta
  (WCAG 1.4.4).
- **Dock active-tab contrast:** `#00b06b` on white (~2.83:1) replaced with
  `--color-action-primary-text`.
- **Touch targets:** 36px back/create icon buttons bumped to 44px
  (`w-11 h-11` / `size-11`) across Expense/Friend/Groups/Manage/Statement/
  Spending/AddExpense/RecordRepayment/Activity/ExpenseCalendar; Friends
  filter chips `min-h-10` + `aria-pressed`.
- **Search labels:** aria-labels added (Friends, Activity, AddExpense,
  currency search).
- **Dead/misleading controls:** "Manage Attachments" no longer claims a
  manager opened; legacy "Tab" branding → Owezy (Privacy, Install, Support
  mailto, privacy cover, Language copy).
- **No catch-all route:** unknown private paths now redirect to `/` instead
  of rendering an empty shell. Sync-error banner is `role="alert"`;
  StartupError has a Try Again action instead of developer instructions.
- **PWA manifest icons:** 192/512/maskable PNGs added (were SVG-only);
  apple-touch-icon points at PNG (iOS ignores SVG).

## Verified good
Design tokens light+dark, focus-visible ring, reduced-motion, focus-trapped
sheets/dialogs, labelled icon buttons, empty states on main lists, mobile
dock/FAB 44px, `truncate`+`min-w-0` on long names.

## Deferred / blocked
- Switch row label (`htmlFor` → Radix button) may not toggle; verify in
  browser. Toggle/chip `aria-pressed` coverage beyond Friends; decorative
  Auth/Onboarding mockups need `aria-hidden` (confirm no interactive
  children per block, in browser). Route-change focus/scroll management.
  Input border contrast (~1.2–1.4:1) vs 3:1 non-text guideline.
  768–1024px content column squeeze. Capacitor splash/status-bar plugins
  installed but never imported (native theme sync unverified on device).
- `UI_UX_ISSUE.md` claims ("all touch targets 44px", "production ready")
  were false/stale; header corrected to point here.

## Update 2027-01-01
Code-level only: no headless browser/device available in this
environment, authenticated screens not exercised. Pinch-zoom fix and
contrast-token fix from 2026-12-28 retained (token now defined in
`src/index.css` for main). Responsive/a11y component work remains in
draft PR #3, not duplicated here. Owner check: 360×800 and desktop,
light/dark, after merge.
