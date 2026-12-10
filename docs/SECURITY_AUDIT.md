# Security audit status

This is a static source review, not a penetration test.

## UI milestone note

No production mutations were performed. The UI hash router accepts only a fixed allowlist of existing view names; it does not put private room IDs in the URL. Dynamic room content continues to be rendered with text nodes in the lobby renderer. This is not a penetration test or complete XSS/security review. Production and repository assets differ; reconcile the live source before deployment.

## Controls observed

- Passwords use salted PBKDF2-SHA-256 with 100,000 iterations. Session secrets are random, only SHA-256 token hashes are stored; cookie is `HttpOnly; Secure; SameSite=Lax`.
- Role checks for admin endpoints run on the server against `admin_roles`.
- Room HTTP and WebSocket routing derives user ID from session, and the socket is restricted to room members.
- Active player views are private; completed rooms reveal remaining hands intentionally.
- Match history and mission claims have database uniqueness protections.
- User-controlled room/player names in the primary lobby/table rendering now use `textContent`; community templates HTML-escape their dynamic values.
- Shuffle uses cryptographic randomness with rejection sampling.

## Open security risks

- No login/register/room-create rate limiting or brute-force control found.
- No verified CSP/security header policy; current inline scripts/styles complicate strict CSP.
- No explicit CSRF token/origin validation; SameSite=Lax reduces some cross-site cookie exposure but is not a complete CSRF review.
- No email verification, password reset or account recovery.
- No request body size limits, spam limits, abuse telemetry or automated security regression suite.
- No dependency audit or deployed-secret review was run.
- D1 room projection changes in migration `0007` are not deployed. Production remains on the previous Worker version.

Do not interpret this review as a security certification or commercial launch approval.
