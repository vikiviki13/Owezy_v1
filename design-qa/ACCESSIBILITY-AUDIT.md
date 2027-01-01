# Accessibility Audit — WCAG 2.2 AA target (2027-01-01)

Fixed: dark primary/white 2.54->5.48:1; dark muted 3.45->~7:1 on surface (#a8a29e); status text colors AA both themes; Toast icon; StatusBadge dark surfaces; focus ring on .input restored + aria-invalid border; placeholder color tokenized; BottomSheet focus trap/initial/restore; quick-add dialog semantics via BottomSheet; aria-pressed/radio selected states; accessible names for date/amount/search/remove controls; PinPad keyboard; 44px targets; 12px text floor in real UI.
Already present: global focus-visible ring, prefers-reduced-motion, aria-labels on dock/FAB/dismiss, role=alert/status in auth/security, alt text on images (avatar decorative alt="").
Deferred: full screen-reader pass, rendered contrast sampling of gradients/photos, Auth/Onboarding mockup tiny text (decorative), heading hierarchy normalization (34 h1s, ~15 combos).
