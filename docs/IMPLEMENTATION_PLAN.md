# Implementation plan

Work is staged to keep changes reviewable. Do not deploy or push without a separate explicit request.

## Stage 0 — Audit and safe development setup

- [x] Preserve pre-existing working-tree edits.
- [x] Create `feature/commercial-readiness` from the current checkout.
- [x] Trace auth, room routing, DO persistence, game actions, client rendering and D1 history.
- [x] Record confirmed issues and verification gaps in `PROJECT_AUDIT.md` and `BUG_REGISTER.md`.
- [ ] Finish the remaining required design documents based on implemented behavior.

## Stage 1 — Correctness and security foundations

- [x] Replace modulo-based server shuffle with rejection-sampled Fisher–Yates.
- [ ] Add regression tests for start transition, pass reset, duplicate actions and private player views.
- [ ] Make room metadata writes fail visibly and reconcile D1/DO lifecycle.
- [ ] Introduce explicit next-round transition; restrict `/start` to `WAITING`.
- [ ] Remove untrusted `innerHTML` in dynamic room/player/community rendering.
- [ ] Align browser and Worker auth validation; add server-side abuse limits.
- [ ] Replace polling with WebSocket push, heartbeat and bounded reconnect.

## Stage 2 — Engine consistency

- [ ] Define and version a specific Sâm Bắc house rules configuration and document disputed variants.
- [ ] Move room transitions into pure engine operations and add deterministic rule fixtures.
- [ ] Make offline practice use the same rule engine and scoring implementation.
- [ ] Add property and randomized tests; do not claim the rules complete until variant choices are approved and covered.

## Stage 3 — Multiplayer lifecycle

- [ ] Define room/player state machine and room lifecycle metadata.
- [ ] Add ready state, seat-relative display, room capacity/ownership constraints and expiry policy.
- [ ] Add action IDs/sequences and state versions; handle duplicate/reordered requests.
- [x] Add 60-second reconnect grace and turn timeout through Durable Object alarms; automated unit/DO coverage passes. Independent-browser network-fault acceptance remains open.
- [ ] Verify private HTTP and WebSocket views with adversarial tests.

## Stage 4 — Product/security operations

- [ ] Add CI, integration and browser tests appropriate to Workers.
- [ ] Add separate staging database/environment and safe migration/rollback procedure.
- [ ] Add rate limiting, security headers/CSP, monitoring, backups and restore rehearsal.
- [ ] Complete privacy, terms, support and legal-readiness review before public launch.
- [ ] Perform mobile QA and measured load tests; report actual limits.

## Current milestone

The audit is documented and the first server-side shuffle defect is corrected. The project is not release-ready. Production deployment and GitHub push are explicitly outside this task unless requested later.
