# Design System Audit — Owezy (2027-01-01)

Tokens before: 14 colors in @theme, consumed as 1,183 arbitrary var() classes; no radius/spacing/shadow/z/type tokens.
Implemented: action-primary/action-primary-hover role tokens (bg-safe both themes), dark status values, status pending/partial surface+fg pairs, error-soft surface, @custom-variant dark bound to .dark class.
Codified roles (documented, opportunistic migration): radius control=rounded-xl, card=rounded-2xl, sheet/hero=rounded-3xl, pill=rounded-full; icon sizes 14/16/18/20/24; type floor 12px real UI; disabled opacity 50; touch target 44px.
PR #3 overlap: it adds design-system-tokens.css + ui primitives (Button/TextField/Select/Segmented/Radio/Checkbox/LedgerRow/FinancialSummaryCard/Skeleton/StatusMessage) with !important legacy overrides. This branch fixes the same contrast root cause directly in index.css + call-site migration, so expect conflicts in index.css/Shell/BottomSheet/AddExpense/RecordRepayment when PR #3 rebases; resolution: keep whichever token names survive, delete !important overrides after migration.
Not done: mass arbitrary-value -> utility rename (1,183 sites, churn without user benefit), radius/spacing token enforcement.
