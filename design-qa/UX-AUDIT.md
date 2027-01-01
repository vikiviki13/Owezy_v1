# UX Audit — Owezy (2027-01-01)

- Touch targets: min-h-8/9/10 controls and 32px dismiss buttons below 44px. FIXED to 44px floor.
- Selected state conveyed by color only: friend toggle, category chips, date options, settings ChoiceRow. FIXED aria-pressed / role=radio+aria-checked.
- Quick-add sheet was a hand-rolled dialog (no role/Escape/label, 32px close). FIXED by reusing BottomSheet.
- BottomSheet lacked initial focus, Tab trap, focus restore. FIXED.
- PinPad had no physical-keyboard support. FIXED digits/Backspace.
- Forms: date/amount/search inputs missing accessible names; friend email/phone wrong type/autocomplete. FIXED labels, type=email/tel, autocomplete.
- Remove-friend chip had no accessible name beyond name+X icon. FIXED aria-label.
- Deferred: notification prefs with no scheduler, fake permission controls, legal-link 404s (from QA pass), Auth/Onboarding illustration palette, full Button/TextField migration (PR #3 primitives, adoption 9 usages/2 pages).
- Navigation IA is sound: 4-tab dock mobile, sidebar desktop, HashRouter; NavLink supplies aria-current.
