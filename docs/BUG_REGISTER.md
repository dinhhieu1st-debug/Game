# Bug register

Severity: P0 blocks release due to data/security/game integrity risk; P1 primary feature incomplete; P2 product/operational improvement; P3 later expansion. Status is based on local source review unless a test is cited.

| ID | File/module | Description and cause | Severity | Fix and verification | Status |
|---|---|---|---|---|---|
| AUD-001 | `worker.js`, `GameRoom.save()` | D1 metadata upsert errors were swallowed after DO state storage. | P1 | D1 write now precedes DO snapshot and errors propagate. SQLite upsert/migration smoke passed; live D1 fault injection remains open. | Fixed locally |
| AUD-002 | `worker.js`, room start | `/start` accepted `finished`; next-round transition was implicit. | P1 | Added owner-only `finished → waiting → starting → playing`; start accepts only waiting and has a recovery alarm. Local concurrent-start integration: one request succeeded and the next returned 409. Four-player acceptance remains. | Fixed locally |
| AUD-003 | `worker.js`, `src/game/turns.ts` | Pass reset had no isolated regression coverage. | P1 | Extracted pure pass transition; regression covers four seats, latest lead, trick clear and counter reset. More 2/3-player cases remain. | Partial |
| AUD-004 | `app.js` | Seat labels used `players[i+1]` rather than the current player's seat. | P1 | Seats are assigned in circular order relative to current user. Visual tests for all seat counts remain. | Fixed locally |
| AUD-005 | `offline.js` | Offline practice reimplements classification, cuts and settlement and has a simple exhaustive-subset bot; it can diverge from online rules. | P1 | Reuse pure game engine APIs and test same fixtures online/offline. | Open |
| AUD-006 | `app.js` | Client uses a separate local classifier to enable/disable actions. Server remains authoritative, but client behavior may disagree with server. | P2 | Reuse engine in client bundle/module or treat server response as authoritative without client rule duplication. | Open |
| AUD-007 | `app.js`, `worker.js` | Fixed reconnect delay and 2.5s room polling had no cap, heartbeat or state version. | P1 | Replaced with heartbeat, capped exponential backoff/jitter, stop-on-leave and monotonic stateVersion. Browser/network fault tests remain. | Partial |
| AUD-008 | `index.html`, `worker.js` | Registration UI had a 6-character password minimum while Worker required 8. | P2 | UI now requires 8 and caps at 128; browser form automation remains. | Fixed locally |
| AUD-009 | `app.js` | Room/player names were interpolated into lobby HTML. | P1 | Room list and lobby now use DOM nodes and `textContent`; full XSS regression suite remains. | Fixed locally |
| AUD-010 | `worker.js`, `src/game/shuffle.ts` | Fisher–Yates previously reduced random integers with modulo. | P1 | Crypto rejection sampling and permutation/rejection unit test; 16 total tests pass. | Fixed locally |
| AUD-011 | `worker.js` | Login has no rate limiting; password verification cost can be abused for brute-force/resource exhaustion. | P1 | Cloudflare rate limit or durable counter with safe thresholds and reset; verify repeated attempts. | Open |
| AUD-012 | `worker.js`, `wrangler.jsonc` | No CSP/security response headers or separate staging binding/configuration found. | P2 | Add tested headers and distinct staging D1/DO environment. | Open |
| AUD-013 | `worker.js`, DO | No action ID or replay cache; match record itself is idempotent. | P1 | Added a per-room serialized request queue to prevent concurrent state forks. Local duplicate concurrent play produced one success and one 409. Explicit action IDs/replay semantics still open. | Partial |
| AUD-014 | DO state | No state version or recoverable `starting` lock existed. | P1 | Added stateVersion and a starting recovery alarm. Player reconnect grace and general turn timeout remain open. | Partial |
| AUD-015 | `schema.sql`, migrations | Room schema lacks visibility, started/finished/expiry timestamps; no room cleanup policy. | P2 | Migration and documented retention/cleanup with DO/D1 consistency tests. | Open |
| AUD-016 | repo/Cloudflare config | No CI, staging isolation, backup/restore rehearsal, load report or E2E four-client suite found. | P2 | Add after correctness baseline; publish measured evidence. | Open |
| AUD-017 | admin APIs | Role checks and basic user/room/report controls exist; role management, event/rules settings and reason-required sensitive actions are incomplete. | P2 | Extend server-authorized audited operations and test denial paths. | Partial |
| AUD-018 | accessibility/mobile | No automated device/responsive visual evidence available in repo. | P2 | Add browser/device smoke and manual visual verification matrix. | Not tested |
