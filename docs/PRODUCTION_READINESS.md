# Production readiness

## State

**PARTIAL — not ready for a broad commercial/public release.** Production requires 18+ self-attestation at login/registration, repairs missing room alarms from persisted state, validates room/match/member transitions and gates start on persisted readiness. Match-scoped safe retries, static asset exclusions and state projections are deployed. Full independent state-machine dispatch, production multi-device acceptance and operational readiness remain open.

## Current evidence

- Latest deployed Worker Version ID: `f7f86120-ef27-4af2-aa36-be1ade3970a8` (2026-12-14), source commit `1b9778c`. Durable Object persistence validates explicit room/match/member model transitions, mirrors compatibility status, represents `starting` as `IN_GAME/DEALING`, and rolls an abandoned deal back to `READY/CREATED`. CI run `49185151156` passed; 139 tests, typecheck, dependency audit and Wrangler dry-run passed. Production smoke: `/` and `/api/health` returned 200, unauthenticated `/api/rooms` returned 401, `/worker.js` returned 404. Transition cases are covered by local DO integration tests; no artificial production room/state was created. Most room actions still use compatibility status, so the state-machine migration remains partial.
- Production `/` and cache-busted `/app.js` returned HTTP 200; CSP is present on page, asset and API responses; `/api/health` returned `{"ok":true}` and unauthenticated room routes returned 401.
- The active-forfeit phase required no schema change. A separate audit then found the invitation table missing from migration history; D1 migration `0008_room_invitations.sql` was applied to production on 2026-12-10, and Wrangler now reports no pending migrations. Authenticated invitation API behavior has not yet been exercised end to end.
- Latest local checks: 139 automated tests in 12 files, strict typecheck including state transition guards, Worker/profile syntax checks, `npm audit` with zero vulnerabilities, diff check and Wrangler dry-run. Production password-change and session-management smokes passed as detailed above. Authenticated browser verification of the profile session panel remains unavailable in this environment.
- Test scope and unverified flows are recorded in `TEST_REPORT.md` and `ROOM_LIFECYCLE_TEST_REPORT.md`.

## Durable Object / D1 projection retry — 2026-12-10

- Commit `c8a4c63` stores the authoritative room snapshot and pending directory-projection marker in DO storage before attempting the D1 projection. D1 failure is retried on the next room request and through the Durable Object alarm; a failed authoritative storage write does not write the D1 projection.
- Local suite: 89 tests in 11 files. Fault-injection tests pass; strict typecheck, Worker/app syntax, diff check and Wrangler dry-run pass.
- Cloudflare version `20df98b3-a30b-4858-9107-760e8eaf6d1e` serves production. `/`, versioned app bundle and `/api/health` returned 200; health body is `{"ok":true}`; `/api/rooms` without a session returned 401; CSP remains present.
- No production outage was induced. Live D1 failure, alarm-delivery and eventual directory reconciliation remain unverified.

## Public room action authorization — 2026-12-10

- Commit `aedf9fc` restricts the authenticated room API to explicit player actions; internal DO endpoints such as `r-create` can no longer be invoked using a caller-selected room code. The authenticated route regression test confirms rejection happens before the DO binding is called.
- Cloudflare version `1b881df7-fd21-45ae-b4b0-d3e44309c109` serves production. `/` and `/api/health` returned 200 with CSP; unauthenticated `/api/rooms/ROOM01/r-create` returned 401. An authenticated destructive attempt was not made in production.

## Bounded D1 projection retry — 2026-12-10

- Commit `9198f76` adds persistent capped exponential retry backoff from 5 seconds to 5 minutes for repeated room-directory D1 failures. Local fault-injection verifies two failures, increasing retry delay and eventual projection success.
- Cloudflare version `11ca1615-ff65-4b05-9869-976b93da1756` serves production. Page and health endpoint returned 200 with CSP; unauthenticated room API returned 401. No production outage was induced.

## Open release gates

1. Authenticated 2–5 client browser gameplay, reconnect and multi-tab behavior.
2. Verify live rate-limit responses, CSP violation behavior across browsers and add negative authorization tests.
3. Browser/network-fault verification of reconnect grace, invitation/private-room authorization and complete room/match/member state machines. Server grace and active forfeiture have unit/DO policy coverage.
4. Social, reward, history, admin and moderation API integration/permission tests.
5. Isolated staging, CI, D1 backup/restore rehearsal, production-like DO/D1 projection retry validation and cleanup monitoring.
6. Responsive/accessibility review, load measurements, privacy and legal review.

See `RELEASE_READINESS.md` and `IMPLEMENTATION_ROADMAP.md`. Do not characterize the game as commercially complete until these gates have evidence.

## CSP and security headers — 2026-12-10

- Commit `46e8d27` adds CSP and baseline security headers to Worker responses; commit `42bb8e4` adds Cloudflare `_headers` for static assets that bypass the Worker.
- Production version `d8445ca5-347d-431e-85b0-5d4e0fbbf912` serves `/`, `/app.js`, and `/api/health` with CSP and expected baseline headers; these endpoints returned HTTP 200.
- Local suite: 72 tests pass, including CSP/header response checks and `_headers` configuration checks; typecheck, syntax, diff and Wrangler dry-run pass. CSP permits inline styles because the UI sets styles dynamically but blocks inline scripts and external script origins.
- Browser CSP violation review, cross-browser UI acceptance and penetration testing are still outstanding.

## Authentication/profile coverage and room-aware logout — 2026-12-10

- Commit `654d3b1` changes client logout to confirm and complete room leave/forfeit before session revocation, and to retain the signed-in state when room leave or logout fails transiently. `index.html` cache-busts the updated app bundle.
- Added Worker auth route tests for registration validation/hash storage, wrong/correct password, case-insensitive login, secure cookie, session reuse across requests, logout invalidation and CSRF rejection. Profile routes now have tests for authorization, self-only editing, history scoping, public achievements and leaderboard parameter whitelisting. These use D1 fakes and do not replace live D1/browser acceptance.
- Production Worker version `cd422820-09ae-4f53-8d6f-28cace7f4003`: `/` and versioned `/app.js` returned 200; app content includes the room-leave-before-logout flow; `/api/health` returned 200 with security headers; unauthenticated `/api/me` returned 401.
- Full suite: 80 tests pass. Strict typecheck, syntax, diff and Wrangler dry-run pass. Real signed-in browser logout/forfeit interaction, live account sessions and rate-limit behavior remain unverified.

## Admin moderation idempotency — 2026-12-10

- Commit `56167ac` makes user suspend/unsuspend and report status changes conditional and batches each state transition with its audit log. Suspending also revokes sessions in that batch; repeated transitions conflict without creating extra log entries.
- Route tests cover anonymous/non-admin denial, self-suspension, session revocation, duplicate transitions and missing reports. SQLite executed equivalent batch statements and confirmed audit rows are written once.
- Cloudflare Version ID `237023d3-38ad-4424-aaec-2f199c5404c9` is serving the Worker. Production `/api/health` returned `{"ok":true}`. No production account, report or moderation data was modified.
- Total Vitest suite: 69 tests pass. Strict typecheck, admin syntax check, diff check and Wrangler dry-run pass. Full authenticated admin UI/D1 acceptance and room-close behavior remain unverified.

## Client reconnect recovery — 2026-12-10

- Commit `a016faa` prevents transient room-state fetch/network/server failures from deleting the saved room code. State restoration retries with capped backoff, and WebSocket reconnect continues retrying with a capped delay rather than stopping after eight attempts. Only 403/404/410 clears the stored room reference; 401 retains it for re-authentication.
- Added DO callback regression tests proving a stale tab socket closing does not mark a player offline while a replacement socket remains, while the final socket close does mark both player and membership disconnected.
- Cloudflare Version ID `e8fc1607-8ba6-42c3-8b03-38112314e42c` is serving the Worker. Production `/api/health` returned `{"ok":true}`, `/app.js` returned 200 and contained the new recovery behavior. Local suite: 71 tests pass; typecheck, syntax, diff and Wrangler dry-run pass.
- Real browser/network fault injection, authenticated multi-device reconnect and an explicit grace-period policy remain unverified.

## Completed-round recovery deployment (2026-12-14)

- Source commit `2a62580` is deployed as Worker Version `82b9c7f6-ad61-4181-ba87-2f3fe0c4c46a` at `https://ame.dinhhieu1st.workers.dev`.
- GitHub Actions CI run `49186251051` passed. Local evidence: 141 tests across 12 files, strict typecheck, Worker syntax, zero dependency audit findings, and Wrangler dry-run.
- Production `/api/health` returned `200 {"ok":true}`; `/worker.js` returned 404, so the server entrypoint remains private. No production game room or D1 failure was induced.
- The new D1 profile/history outbox is locally fault-injection tested. Live D1 outage/alarm delivery, physical-device acceptance and the remaining master-spec items remain open.

## Persisted-phase action guard deployment (2026-12-14)

- Source commit `effc86d` is deployed as Worker Version `cd30ed16-3781-40a1-ad7c-a69e79a7e3aa`.
- GitHub Actions CI run `49186692012` passed; local suite has 143 passing tests, with typecheck, Worker syntax, diff check and Wrangler dry-run also passing.
- Production `/api/health` returned 200 and `/worker.js` returned 404. No production room was created or mutated for this check.
- This deployment gates join/rematch/Sâm/play/pass on persisted phases alongside compatibility status. Full state-machine migration and production gameplay acceptance remain open.

## Room-directory pagination production deployment (2026-12-14)

- Source commit `47a63c0` deployed as Worker Version `551c3211-256f-4c09-8ed2-e2c453607798`.
- GitHub Actions CI run `49187691101` passed. Production `/`, `/app.js`, and `/premium.css` returned 200; the HTML and JavaScript responses contain the pagination control and loader. `/api/health` returned 200, unauthenticated `/api/rooms` returned 401, and `/worker.js` returned 404.
- D1 migration `0010_public_room_cursor_index.sql` is applied; Wrangler reports no pending migrations. The remote index was confirmed by `PRAGMA index_list('rooms')`.
- No authenticated production room was created or changed. The in-app browser runtime reported no available browser, so visible interaction and authenticated production pagination remain unverified.

## Privacy-filtered Worker logging deployment (2026-12-14)

- Source commit `dd07e61` deployed as Worker Version `06455ede-ff0e-4aaa-aaaf-7ff9a996ffe5` to `https://ame.dinhhieu1st.workers.dev`.
- GitHub Actions CI run `49188548661` passed tests, typecheck, syntax and dependency audit. The full suite has 145 passing tests across 12 files.
- Production `/api/health`, `/`, `/app.js`, and `/premium.css` returned 200. `/worker.js` returned 404. The working tree was clean after deployment.
- Local injected-failure tests verify a generic 500 and structured logs without request token or exception text. Production log delivery, retention and alerting were not verified; no live failure was induced.
- D1 Time Travel info returned a bookmark. Retention tier and restore rehearsal remain unknown/unverified; no production restore was attempted.

## Workerd test and static-asset exclusion deployment (2026-12-14)

- Source commit `9d7ff81` deployed as Worker Version `3ed012c4-1301-4b3c-b7c2-02dfa9107045` to `https://ame.dinhhieu1st.workers.dev` after CI run `49191132640` passed Node tests, local workerd integration, typecheck, audit and syntax checks.
- Production `/api/health`, `/`, `/app.js`, and `/premium.css` returned 200. `/worker.js`, `/vitest.workers.config.js`, `/src/server/worker.runtime.workers.js`, and `/.github/workflows/ci.yml` returned 404.
- Deployment contains the `.assetsignore` safeguard. The new workerd test suite itself runs only against local simulated D1/DO bindings; no production account, room, or D1 data was changed.
