# Accessibility audit

This is a code-level preliminary review, not WCAG 2.2 AA certification.

- Native buttons and inputs are retained; focus-visible styling added in `premium.css`.
- Existing toast is a status region; game round summary uses `aria-live`.
- Existing cards expose value and suit labels.
- Reduced-motion preference is honored.
- Age note has an accessible label; mobile nav has a navigation label.

Open items: keyboard-only end-to-end review, screen reader test, contrast measurements for every state, touch target audit, login error announcements, modal focus management, and review of all dynamic updates. Do not claim AA compliance until these are completed.
