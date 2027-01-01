# Design Audit — Owezy (main 3da2258, 2027-01-01)

Method: code-level audit of all 47 .tsx files + index.css; contrast ratios computed from token hex. No headless browser in environment; authenticated screens not exercised (no test account). Rendered check limited to local build/preview smoke of unauthenticated entry.

## Critical
- Dark-mode primary as background under white text: 2.54:1 (needs 4.5). ~105 bg call sites. FIXED via --color-action-primary role token.
- dark: variants followed OS, not in-app theme (no @custom-variant in Tailwind v4). FIXED one line.

## High
- Dark muted text 3.45–3.71:1. FIXED token raised to #a8a29e.
- Status colors had no dark values; warning/success/info text failed AA in light. FIXED both themes.
- StatusBadge hardcoded light pastels; ExpenseDetail delete bg-red-50 slab in dark; Toast icon 3.19:1. FIXED token surfaces.
- Primary hover was a no-op in light; FAB gradient white icon ~1.92:1. FIXED.

## Medium
- 219 hand-rolled buttons drift (radius/height/disabled opacity). Disabled opacity standardized to 50; heights floored via min-h-11 sweep. Full primitive migration remains PR #3 territory.
- .input: no min-height, placeholder unspecified, focus ring suppressed. FIXED.
- Real-UI text at 9–11px (Home date, FriendDetail labels, badges). FIXED floor 12px outside Auth/Onboarding mockups.
- Auth/Onboarding hardcoded mint palette (87% of hex) doesn't adapt to dark. DEFERRED (illustration system, needs design decision; PR #3 also leaves it).

## Already good
Warm stone+emerald identity, token coverage in core screens, focus-visible ring, reduced-motion, safe areas, tabular amounts, glass dock/receipt-edge signatures.
