# Security audit status

This is a static source review, not a penetration test.

## Current audit note — 2026-12-11

This review is static plus local Durable Object integration tests, not a penetration test. Production responded successfully before this phase, but authenticated production mutations were not used. Cloudflare reports a deployment version, not its source SHA. See `DEPLOYMENT_VERSION_AUDIT.md`.

## Controls observed

- Passwords use salted PBKDF2-SHA-256 with 100,000 iterations. Session secrets are random, only SHA-256 token hashes are stored; cookie is `HttpOnly; Secure; SameSite=Lax`.
- Role checks for admin endpoints run on the server against `admin_roles`.
- Room HTTP and WebSocket routing derives user ID from session, and the socket is restricted to room members.
- Active player views are private; completed rooms reveal remaining hands intentionally.
- Match history and mission claims have database uniqueness protections.
- Authenticated users can list session timestamps/current-session status without exposing token identifiers and revoke other sessions; production temporary-account smoke confirmed the calling session remains active and revoked sessions receive 401.
- User-controlled room/player names in the primary lobby/table rendering now use `textContent`; community templates HTML-escape their dynamic values.
- Shuffle uses cryptographic randomness with rejection sampling.
- Room `/state` now requires membership; room policy tests prove outsider requests return 403.
- Waiting/post-game leave is idempotent. Active forfeit removes room membership while preserving match seats/turns; forfeited players cannot read room state or issue actions, and remaining turns use existing game timeout validation.
- Removed members' WebSocket connections are closed when the room broadcasts state.
- Ready transitions require membership and a waiting room; start requires every seat to be connected and ready.
- Cloudflare Rate Limiting bindings now throttle authentication by source IP and IP/name pair, and room creation by account. These limits are approximate per Cloudflare location; they are abuse-friction controls, not a strict global quota.
- Worker responses now add CSP (`default-src 'self'`, no inline scripts, no objects, no framing, same-origin forms; the configured production WebSocket origin plus local development WebSocket origins), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, a strict-origin referrer policy, and a Permissions Policy disabling camera/microphone/geolocation. Dynamic inline styles remain allowed because the UI sets card/animation/progress styles via CSSOM; inline JavaScript, external scripts, and external connections are not allowed by CSP.
- Production verification confirmed CSP and baseline headers on page, asset, and API responses. This verifies response delivery only; it does not establish that all browser flows are violation-free.
- Worker 5xx failures and retryable room/profile projection failures now emit structured JSON logs with request ID, coarse route, status/phase, attempt and duration fields; raw request paths, account identifiers, exception messages, tokens and card data are excluded. Unit coverage verifies thrown asset errors become a generic 500 and do not leak exception/query secrets. Cloudflare observability is enabled; production log delivery/retention and alerting remain unverified.

Cloudflare documents this binding as approximate and location-scoped; validate actual 429 behavior after deployment: [Workers Rate Limiting API](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).

## Open security risks

- Rate limiting exists for login/register and room creation, but actual 429 behavior, distributed abuse resistance and account lockout UX are not integration-tested.
- CSP and baseline headers are tested and verified on production responses, but inline styles remain allowed and no browser CSP-violation review or penetration test has been completed.
- CSP and baseline security headers are covered by Worker response tests and production response checks; inline styles remain allowed, and no browser CSP-violation review has been completed.
- Mutating /api/* requests now require an exact Origin match or Sec-Fetch-Site: same-origin; unit coverage exercises mismatch, cross-site metadata, same-origin and missing metadata. This is a same-origin defense, not a synchronizer-token design or penetration test.
- No email verification, password reset or account recovery.
- No request body size limits, comprehensive spam telemetry or alerting. Current structured logs cover server errors and retry failures, not every invalid move/auth rejection.
- CI runs `npm audit --audit-level=moderate` and current reports zero known vulnerabilities; a deployed-secret review and penetration test have not been completed.
- Cross-service D1/DO consistency under injected failures is not tested.
- Room invitation routes and room privacy/visibility need a dedicated authorization audit.
- No adversarial WebSocket, multi-tab, replay, rate-limit, or concurrent leave/start test suite.

Do not interpret this review as a penetration test, security certification, or commercial launch approval.
