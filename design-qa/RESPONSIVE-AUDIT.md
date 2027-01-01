# Responsive Audit — Owezy (2027-01-01)

Method: code-level only; no headless browser available, no screenshots claimed. Breakpoints assessed: 360x800, 390x844, 430x932, 768x1024, 1024x768, 1280x800, 1440x900, 1920x1080.
- Layout: mobile-first max-w-2xl content column, md: sidebar (w-72) + dock hidden; forms/details hide dock. Sound at tablet/desktop; content column stays readable, not stretched.
- 360px: Auth card max-w-[350px] fits; decorative absolute illustrations are the main overflow risk. FIXED overflow-x: clip on body.
- Touch targets floored at 44px helps 360–430 widths.
- Tables: none; ledger rows are flex lists, no horizontal scroll needed.
- Deferred: rendered verification at each breakpoint and authenticated screens (needs headless browser + test account).
