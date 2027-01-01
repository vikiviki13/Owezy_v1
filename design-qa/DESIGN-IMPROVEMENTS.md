# Design Improvements Implemented (2027-01-01)

1. Token layer: @custom-variant dark; action-primary roles; dark status/muted values; status surface pairs; error-soft.
2. 105 primary-background call sites migrated to action token across 33 files; Shell gradient + FAB gradient AA-safe.
3. .input: 44px min-height, placeholder token, focus ring, aria-invalid state.
4. Touch-target floor 44px (min-h sweep + dismiss buttons).
5. Real-UI type floor 12px in Home/FriendDetail/Shell/DataSync/Security/ExpenseDetail.
6. Disabled opacity standardized to 50.
7. StatusBadge/Toast/ExpenseDetail/SettingsUI dark surfaces.
8. overflow-x clip guard.
Before/after: dark CTAs white-on-#10b981 (2.54:1) -> white-on-#047857 (5.48:1); forced theme now matches dark: surfaces; muted timestamps readable in dark; inputs visibly focus-ringed like buttons.
9. Cascade-layer fix: .input moved to @layer components so pl-10/w-28/rounded-l-none utilities win; .safe-top/.safe-bottom now calc(base + env) instead of overriding page padding to env-only.
10. Dock fits 360px (tighter inactive tabs under 430px); color-scheme light/dark for native controls; Toast role=status; EditProfile fixed bar md:left-72 aligned to sidebar; Avatar initials aria-hidden; WhatsApp button contrast; chip/text-action 44px sweep.
