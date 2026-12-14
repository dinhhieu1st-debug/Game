# Test report — full-product P0 slice

Date: 2026-12-10. Branch: `feature/full-product-completion`.

## Automated evidence

- Latest state-model/member-lifecycle change: 139 tests passed in 12 files; strict typecheck, Worker syntax and diff checks passed. GameRoom integration covers persisted `DEALING` start denial despite legacy `waiting`, explicit `READY→IN_GAME/DEALING` persistence, and alarm rollback to `READY/CREATED`; unit tests verify invalid explicit skips and member-state changes.
- Commit `1b9778c` deployed as Worker version `f7f86120-ef27-4af2-aa36-be1ade3970a8`; CI run `49185151156` passed. Production `/` and `/api/health` returned 200, unauthenticated `/api/rooms` returned 401, and `/worker.js` returned 404. No production room state was altered to inject an invalid transition.
- Commit `3c554fb` deployed as Worker version `793faff1-8b70-4a62-b45f-37935c5431c4`; CI run `49183902406` passed. Production `/` and `/api/health` returned 200, unauthenticated `/api/rooms` returned 401, and `/worker.js` returned 404. State mismatch behavior was verified in the local DO integration harness; production state was not modified to manufacture that condition.
- Latest suite for the account-session-management change: 134 tests passed in 12 files; strict typecheck, Worker/profile syntax checks, dependency audit (zero vulnerabilities), and diff check passed. Wrangler dry-run validated packaging and bindings.

- Current `npm test`: 99 tests passed in 11 files. Historical P0-phase coverage is retained below; tests added later cover reconnect grace, D1 projection failure/retry, public room action authorization, admin room-close audit outcomes, room invitation block enforcement and its claim race, CSP headers, auth/session and profile routes. Browser E2E evidence is documented separately below and is not included in this Vitest count.
- `npm run typecheck`: passed, including new room state model types.
- `node --check worker.js` and `node --check app.js`: passed.
- `git diff --check`: passed.
- `npx wrangler deploy --dry-run`: assets, Worker bundle, D1 and Durable Object bindings validated; this command does not deploy.
- Wrangler dry-run confirms the three Cloudflare Rate Limiting bindings and their configured thresholds; actual 429 responses are not simulated by this local unit suite.
- New direct `GameRoom` integration tests exercise member-only state reads, duplicate join, readiness-gated start, duplicate start rejection, owner transfer/idempotent leave, and active-match forfeiture with seat/turn retention, member access removal, legal server timeout actions, owner succession and abandoned-room expiry. Tests use in-memory Durable Object storage and no D1.
- Room projection fault-injection tests use a fake D1 and Durable Object storage: repeated D1 failures preserve committed authoritative room state, schedule capped exponential retry (5s then 10s), and eventually project idempotently from the alarm; a DO snapshot failure prevents a D1 projection write. These tests do not reproduce Cloudflare's live alarm delivery or cross-service outages.
- Pure room policy tests cover readiness, waiting/finished leave, owner succession, empty-room closure, active-match protection, and start conditions.
- Pure pass-transition tests cover 2–5 seats.
- HTTP/DO tests cover cross-origin mutation rejection, wrong-turn play, non-owned cards, server turn advancement and concurrent start serialization.
- Worker auth-route tests cover register validation, password hash storage, login failure/success, case-insensitive account lookup, secure session cookie, session use from another request/device, logout invalidation and cross-origin mutation rejection. D1 is a test fake; Cloudflare `crypto.subtle.timingSafeEqual` is polyfilled in Node tests.
- Authenticated Worker routing test verifies the internal room creation action returns 404 and does not call the Durable Object through the public `/api/rooms/:code/:action` route.
- Private room-state boundary tests verify the Worker forwards the authenticated session ID instead of a caller-supplied `x-uid`, while the Durable Object rejects non-members with 403.
- Local Chromium E2E with two independent browser contexts: register two accounts, create/join a Tiến Lên room, ready both players, start, verify each private hand has 13 cards, play the opening 3♠, verify both clients render the same table play and only the actor hand drops to 12. No `pageerror` events after the profile refresh recursion fix. This is a local Worker/D1/DO run, not production multi-device acceptance.
- Local Chromium E2E with four independent browser contexts: register four accounts, create a four-seat Tiến Lên room, join by room code, ready all players, start, and verify every client sees three opponents and a private 13-card hand. The client holding 3♠ opens; all four clients render the same table card and only the actor hand drops to 12. No `pageerror` events. This is a local Worker/D1/DO run, not production multi-device acceptance. Test accounts and room were deleted from local D1 afterward.
- Local Chromium E2E with three independent browser contexts: register three accounts, create a three-seat Tiến Lên room, join by code, ready all, and start. After all clients converged, each showed two opponents and 13 private cards. The client holding 3♠ opened; all three rendered one matching table card, only the actor hand decreased to 12, and no `pageerror` events occurred. Local test users and room were deleted from D1 afterward. This is not production or physical-device acceptance.
- Local Chromium E2E with three separate accounts: create a Sâm room, join two members, confirm owner leave through the named-room dialog, verify former owner receives 403 on private state, then verify remaining players retain the room and can start. Both remaining clients enter the table, with no page errors. Test room/accounts were removed from local D1. This is not production acceptance.
- Local Chromium lobby E2E: create waiting Sâm and Tiến Lên rooms in separate sessions; refresh a third account's lobby; verify game filters isolate each code, accent-insensitive search for `sam` finds Sâm, and room-code search returns the exact room. Open the join dialog, verify initial keyboard focus, enter a lowercase code and join successfully. No `pageerror` events. Local E2E users/rooms were deleted afterward. Directory refresh remains 8-second polling plus explicit refresh, and the API returns at most 30 rooms; global push updates are not implemented.
- Local Chromium mobile viewport smoke at 375 x 812: lobby document had no horizontal overflow, room search remained inside viewport, join dialog fit the screen and focused its code input, Escape closed it, and no page errors occurred. This covers the lobby only, not every screen or a physical device.
- Local Chromium E2E with two independent browser contexts: create/join a Sâm room by exact code, ready/start, enable and submit Báo Sâm on one client and Không Sâm on the other, verify both controls close, both 10-card hands remain, both clients show the selected Sâm caller and no `pageerror` occurs. The choice window resolved in under one second after the controls appeared. This is local runtime evidence, not production acceptance.
- Local Chromium E2E with five independent browser contexts: create a 5-seat Sâm room, join by exact code, ready all five, start and resolve mixed Sâm decisions; all clients showed four opponents, private 10-card hands and identical caller state. The caller then played a single; all five rendered the same card and play, only the caller hand fell to 9, and no `pageerror` occurred. This does not verify physical devices or production authentication.
- Local Chromium reconnect E2E with two accounts: start a Tiến Lên room with 13-card private hands, take one context offline and reload it to close its active socket, verify the other client sees the reconnect deadline, restore network and reload in the same browser session, then verify room re-entry, cleared disconnect marker and all 13 cards retained. No `pageerror` events. This tests browser offline/reload behavior, not a physical router outage or production network path.
- Local Chromium account E2E with separate browser contexts: register on context A, log in to the same account on context B, log out only A, reload B and confirm its session remains valid. No `pageerror` events. This verifies local D1 session behavior but not physical devices or production D1.
- Admin room-close tests cover required reason validation, intent-before-DO audit, applied/rejected/uncertain outcomes, and DO duplicate-close rejection. Browser interaction and live D1 failures remain untested.
- Profile route tests cover private profile/history auth, caller-only profile edits, invalid display-name rejection, history owner scoping, public achievements and whitelisted leaderboard sorting. The database is a route fake, not live D1.
- Logout UI now confirms and completes room leave/forfeit before ending the session; this browser interaction has syntax review but no automated browser acceptance.

## Not tested

- Live D1 writes and Cloudflare alarm delivery/reconciliation during real D1/DO outages. Local injected D1/DO projection failures are covered above.
- Physical devices, real router/network-fault behavior, or races across production requests. Local Chromium covers two-, three- and four-client Tiến Lên and five-client Sâm WebSocket synchronization. The 60-second server reconnect grace has unit and local Durable Object handler coverage, with a separate two-context offline/reload/reconnect browser run.
- Production account mutations, mobile rendering, visual/keyboard/screen-reader acceptance, 20-game run, security penetration, backup/restore, stress/load/cost.

Chromium Playwright was available through the local Python environment and used for the local multi-context scenarios above. No physical-device, production-authenticated browser, or accessibility lab was available. A `200` HTTP health response is not a substitute for those checks. See `ROOM_LIFECYCLE_TEST_REPORT.md` and `RELEASE_READINESS.md`.


## Private-room access and invitation gating ? 2026-12-10

- Private room visibility is now selected at creation, persisted in the Durable Object and D1 directory, and excluded from the public waiting-room listing. Invitations may be sent only by the room owner. Accepting an invitation forwards its identity to the room, which verifies the accepted invitation belongs to that user and room before allowing a private join.
- Added DO integration coverage for private-room persistence, direct-join denial, and accepted-invitation admission; invitation route coverage rejects non-owner sends and verifies invite identity forwarding. Full suite: 99 tests in 11 files; typecheck and Worker/client syntax checks pass.
- Wrangler local D1 migrations cannot bootstrap against the existing local state: migration `0002_tienlen_game_type.sql` stops with `duplicate column name: game_type`. A full browser E2E against a clean local DB was therefore not run. Production database was not touched by this failure.
- Status at the time of this entry: locally unit/integration verified; browser multi-account acceptance was still open. Superseded by the clean-database browser acceptance immediately below.


### Follow-up: clean-database browser acceptance (2026-12-10)

- The earlier local browser-test blocker was resolved without changing the existing Wrangler state: bootstrapped a separate ignored persistence directory from `schema.sql`, ran local Worker on port 8788, and used three isolated headless Edge browser contexts.
- Verified: (1) a third account entering a private room by shared code remains in the lobby and sees `This room requires an accepted invitation.`; (2) owner searches for the guest and sends an invitation, the guest accepts, and both land in the same private lobby with two members; (3) a separate viewer's public lobby contains a public room and excludes the private room code. All three account registrations and room operations used local isolated D1/DO only.
- Edge profile and isolated local persistence were stopped and deleted after the run. No production users or rooms were created. This closes the local browser acceptance gap for private-room visibility and invitation admission; production multi-account acceptance remains open.


## Push-based public room lobby ? 2026-12-10

- Added a globally connected Durable Object that broadcasts only a generic `rooms-changed` signal. Room Durable Objects compare the public waiting-room projection and publish only after D1 directory sync succeeds; private rooms and game moves do not trigger public lobby events. Failed publishes persist a retry marker and use the existing capped alarm retry path. The browser refreshes immediately on the signal, reconnects with capped backoff and heartbeat, and retains a 30-second polling fallback.
- Unit/integration coverage: public create/join/start publish, READY and in-game state changes do not publish, private create/join do not publish, lobby payload contains no room/card data, failed publish is retried by alarm, and unauthenticated socket access returns 401.
- Local E2E: two independent Edge contexts logged in; the viewer had an open lobby WebSocket. A host created a public room and it appeared for the viewer in 221ms. A private room created next remained absent from the viewer's listing.
- Latest suite: 104 tests in 11 files; strict typecheck, app/Worker syntax checks, diff check, and Wrangler deploy dry-run pass. The change adds the `RoomLobby` Durable Object with migration `v2`; production deployment and real production fan-out/capacity acceptance are the remaining gates.


### Owner-management browser acceptance (2026-12-10)

- Three isolated authenticated Edge contexts created a waiting room and joined the same code. The owner removed the third player using the confirmation dialog; that account returned to the lobby while the two remaining members stayed in the room.
- The owner transferred ownership to the remaining guest. The former owner lost the close control and the new owner gained it. The new owner closed the room; both connected clients were returned to the room list by the server event.
- All actions used a separate local D1/DO persistence directory. The account/room data, Edge profile and local persistence were removed after the run. Automated route/DO tests remain the evidence for direct non-owner authorization and repeat/race handling.


### Same-account multi-tab reconnect acceptance (2026-12-10)

- In isolated local D1/DO with two authenticated accounts, the room owner opened a second tab in the same Edge browser context. The second tab restored the waiting room and opened its own room WebSocket. Closing the first tab left the owner connected with no reconnect deadline. Closing the final tab marked the owner disconnected and exposed the 60-second reconnect deadline to the other player. Opening a new tab before expiry restored the owner as connected and cleared the reconnect deadline.
- The attempt to simulate a physical network drop using DevTools network emulation did not close Chromium's already-open WebSocket; this is not accepted as evidence of network-fault recovery. Existing unit/DO tests cover replacement sockets, final-socket grace and reconnection policy, but real network faults and production reconnect remain open.
- Temporary local accounts, Durable Object state, Edge profile and D1 persistence directory were removed after the run. Production data was untouched.


## Authentication rate-limit acceptance ? 2026-12-10

- Expanded route tests to verify both IP and IP/username denials return 429 before account insertion/password lookup, normalized username keys, and limiter service errors return 503.
- Local Wrangler with isolated D1 and configured bindings: one registration plus seven wrong-password logins for the same username returned 401; the next attempt and a subsequent correct-password login returned 429. With a separate controlled client IP and distinct unknown usernames, requests 1?30 returned 401 and request 31 returned 429. This confirms the configured local binding thresholds and the same-origin mutation guard.
- The local test account and D1 persistence were removed. No production login attempts or account data were used. Production per-location distribution, real edge traffic and false-positive behavior remain unverified.


## Shared browser game engine ? 2026-12-10

- Added a reproducible esbuild step for the shared pure TypeScript rule engine, bot move selection and settlements; the generated browser asset is loaded before application scripts. Online client move affordances and offline practice now call those shared rules.
- Regression coverage verifies the practice bot finds a Ti?n L?n ??i th?ng that cuts a single 2. Strict typecheck includes the browser facade; complete Vitest suite: 107 tests in 11 files. `node --check` passed for Worker and browser scripts, `git diff --check` passed, and a direct Node smoke verified Sam Bac straight classification, Ti?n L?n pair-run cut and Sam Bac settlement.
- The in-app browser service reported no available browser, so an interactive practice/game UI run could not be performed. No visual or production gameplay acceptance is claimed.


## Stable room seats and turn identity - 2026-12-11

- New members receive persistent seatIndex values; currentTurnPlayerId identifies the active player. The numeric turn field is mirrored for existing clients and persisted snapshots. Pass order, timeout actions, Bao Mot adjacency, S am caller priority and host succession use stable seat order. roomVersion tracks room/member changes, stateVersion tracks each persisted transition, and each match records matchId plus rulesVersion.
- Legacy Durable Object state migrates on request or alarm. Migration persists without extending the room expiry. Tests cover reordered player arrays, migration idempotency, stable pass/host ordering, room/member versus state versions, seat allocation and versioned match start.
- All 111 tests in 11 files pass; strict typecheck, Worker syntax, diff check and Wrangler deploy dry-run pass.
- Commit 4d35b5c deployed as Worker version 8d3ec306-da98-4fd4-8f8d-d56810aebedb. Production /, /app.js and /api/health returned HTTP 200; health returned {"ok":true}. No existing production room was read or mutated for migration acceptance.
- Interactive authenticated browser acceptance and real existing-room migration remain open.
# Current verification — 2026-12-11

- `npm test`: 12 files, 131 tests passed.
- `npm run typecheck`: passed, including new room state model types.
- `node --check worker.js`, `node --check app.js`, and `git diff --check`: passed.
- `npm audit --audit-level=moderate`: zero vulnerabilities.
- GameRoom idempotency tests cover concurrent same-ID calls (one state transition), retry after the turn deadline, payload mismatch, old-match replay, non-member replay rejection, failed authoritative storage write with safe retry, and Sâm decision replay/conflict.
- Authenticated Worker routing test verifies actionId/matchId forwarding while the server derives the user ID from the session. UI retries action requests up to three attempts with the same actionId, matchId and body after network errors.
- Production Worker `5b1b13a3-3c0d-4680-886c-4296b95c8061` contains match-scoped replay, state-model projections, 18+ self-attestation and room-alarm reconciliation. Production smoke verified `/`, `/app.js`, `/api/health` return 200 and `/worker.js` returns 404. Authenticated browser network-loss replay and existing-room migration acceptance remain open.
- RoomState/MatchState/MemberState projections persist and appear in room views; tests cover lifecycle mapping, legacy migration and expiry preservation. The legacy status-based transition engine remains active, so independent authoritative state machines are still incomplete.
- Registration and login now require an explicit `ageConfirmed: true` assertion in the Worker as well as a required UI checkbox; regression tests reject missing/false assertions. This is self-attestation only, not age/identity verification. `docs/RELEASE_READINESS.md` records that limitation.
- Durable Object alarm scheduling retries transient failures up to three times, and each room request reconciles the persisted room deadline with the actual alarm. Failure-injection verifies that a room whose snapshot is stored while all initial alarm writes fail gets its expiry alarm restored on the next request. Cloudflare production alarm delivery and prolonged platform outages remain unverified.
- Durable Object persistence now validates allowed RoomState/MatchState/MemberState transitions; illegal skipped game phases and reactivation of kicked members are rejected before writing. Room start checks persisted `roomState=READY` plus the full connected/ready roster. Compatibility `status` remains the route/action driver; complete state-machine migration is still open.
- Notification inbox unread counts now include all unread rows even though only the latest 50 are displayed. Community UI renders the unread badge and a mark-all-read action using the existing owner-scoped API; route tests cover totals above 50. Browser interaction could not be checked because no browser runtime is available in this environment.
- Authenticated password change now verifies the current PBKDF2 hash, validates bounded input, updates the password and revokes other sessions in one conditional D1 batch while preserving the current session. Route tests cover success across two sessions, incorrect current password, invalid lengths and full rollback if the batch fails. The profile UI exposes current/new/confirm fields; password reset/recovery still needs a verified recovery channel.
- Commit `ec04683` deployed as Worker version `0a032633-c4c5-43d6-879f-e2248ab5f804`; GitHub Actions run `48737851777` passed. Production `/`, `/social.js`, `/social.css`, and `/api/health` returned 200; the notification assets contain the unread/read-all controls, and anonymous notifications returned 401. No production account or room data was accessed or modified.



## Production password-change smoke (2026-12-11)

- On the deployed Worker `351f45e6-d7dc-4bc3-848b-65b445044a2e` (source `fcfd71d`), a uniquely named temporary account registered and logged in; password change returned 200. The originating session remained valid, a second session was revoked (401), the old password was rejected (401), and the new password logged in (200).
- The temporary account was removed from remote D1; a follow-up count query returned zero. No existing player account or room was used. This verifies the password-change path against production D1/Worker but is not a browser UI or multi-device acceptance run.

## Production session-management smoke (2026-12-11)

- Deployed Worker `82e59e9f-d9b6-4cc1-b5d1-84370abd0f40` (source `0f55542`) registered a unique temporary account and issued two login sessions. The authenticated listing returned both, marked only the calling session as current, and contained no session token/hash fields.
- Revoking other sessions returned 200 with one revoked; the current session remained valid, the other returned 401, and repeating the revoke returned zero changes. The temporary account was deleted and a remote D1 count confirmed zero remaining.
- Production `/api/health`, `/index.html`, versioned `/profile.js`, and `/profile.css` returned 200. Browser automation was unavailable (`agent.browsers.list()` returned no connected browser), so the rendered profile panel and its confirmation interaction remain unverified.

## Completed-round D1 failure recovery (2026-12-14)

- Game completion now persists the authoritative finished snapshot and a profile-sync outbox marker before projecting history, XP, streaks, and achievements into D1.
- A failed D1 batch leaves the round result intact and schedules a capped-backoff Durable Object alarm. Retried per-player history inserts are idempotent; successful projection clears the marker.
- Regression coverage injects the first D1 write failure, reads back the persisted winner/results, then fires the DO alarm and verifies the round is recorded once. The focused GameRoom/profile-history set passes 40 tests; the full suite passes 141 tests. Typecheck, Worker syntax, diff check and Wrangler dry-run pass.
- This is local fault-injection evidence. Production D1 outage/alarm behavior is not induced or claimed.

## Persisted-phase dispatch guards (2026-12-14)

- Join, next-round, Sâm decision, play and pass now require their compatibility phase and, when present, an allowed persisted RoomState/MatchState. Legacy snapshots without models keep the status fallback.
- Regression tests present contradictory persisted phases and verify join/play are rejected without adding a member or removing a card; lifecycle tests cover PLAYING, DEALING, POST_GAME and legacy fallback.
- Full suite: 143 tests across 12 files passed. Strict typecheck, Worker syntax, diff check and Wrangler dry-run passed. Local evidence only; production state fault injection is not performed.

## Internal room-header trust boundary (2026-12-14)

- Extended the authenticated room-router regression to send forged `x-timeout-auto` and `x-admin` headers alongside valid action metadata. The Durable Object receives the session-derived user ID and allowlisted action/match IDs, while both internal headers are absent.
- Auth integration suite: 17 tests passed; diff check passed. This verifies the existing production code boundary; test-only change, so no Worker deployment was required.

## CI action runtime maintenance (2026-12-14)

- Updated `actions/checkout` and `actions/setup-node` to their Node 24 runtime majors while keeping the project runtime at Node 22.
- GitHub Actions run `49186950113` passed all audit, test, typecheck and syntax steps. Run log contains no Node 20 deprecation warning.
- Official action documentation confirms the current majors use Node 24: [checkout](https://github.com/actions/checkout), [setup-node](https://github.com/actions/setup-node).

## Room-directory cursor pagination (2026-12-14)

- `GET /api/rooms` now returns a 30-row page, opaque keyset cursor and `hasMore`. The keyset `(created_at, room_id)` is stable when many rooms share a timestamp; malformed cursors return 400. The lobby can load further pages, deduplicates room IDs, and keeps search/filter feedback clear while more pages remain.
- API integration test paginates 32 tied-timestamp rooms across two pages, verifies no gap/duplicate at the boundary, checks the terminal cursor and malformed input. Authenticated API suite: 18 tests; full suite: 144 tests in 12 files.
- D1 migration `0010_public_room_cursor_index.sql` applied remotely. Wrangler reports no pending migrations; remote `PRAGMA index_list('rooms')` confirms `idx_rooms_public_cursor`.
- Typecheck, Worker/app syntax, diff check, dependency audit and Wrangler dry-run pass. Browser UI interaction could not be inspected: the required in-app browser runtime reported no available browser session. Production UI acceptance remains open.

## Worker failure logging and D1 recovery audit (2026-12-14)

- The Worker now awaits the asset/route handler inside its request boundary. Rejected asset promises return a generic 500 and emit one structured JSON error containing request ID, coarse route label, method, status and duration. Integration coverage injects an exception containing sensitive text and a token query parameter and verifies neither is logged.
- Retried room/profile/lobby projection failures emit structured JSON events with retry phase and attempt. Logs omit raw request paths, identity, exception text, tokens and card data.
- Full suite: 145 tests across 12 files passed. Strict typecheck, Worker syntax, diff check, Wrangler dry-run and `npm audit --audit-level=moderate` passed (zero findings).
- Production D1 `time-travel info` returned a current bookmark. The account's retention tier is unknown and no restore was performed; production recovery remains unverified. Cloudflare log delivery, retention and alerting also remain unverified.

## Authenticated public room lifecycle route (2026-12-14)

- Added a Worker integration test with two separately registered accounts and a real `GameRoom` backed by deterministic in-memory DO storage. Both clients enter through public authenticated routes: owner creates, guest joins by code, both ready, owner starts, the opening-card owner plays, the next player passes, and a player leaves during the active match.
- The test verifies the active departure preserves the match roster/seat with forfeited state and removes that user's active room membership. This exercises the Worker session identity forwarding and DO actions together; it does not simulate actual WebSockets, network reconnect, close/host-transfer routes, or lifecycle races.
- Full suite: 146 tests across 12 files passed. Typecheck, Worker syntax and diff check passed. This test-only change does not alter the deployed Worker.

## Authenticated private-room invitation route (2026-12-14)

- Added a Worker integration test with two independent accounts, a private `GameRoom`, and D1-like invitation/notification storage. Direct join by the recipient returns 403; the host creates an invitation, the recipient accepts it through the social API, and the accepted invitation authorizes the DO join. The test checks the invitation is bound to the recipient and room and that exactly one notification is stored.
- Full suite: 147 tests across 12 files passed. Typecheck, Worker syntax and diff check passed. This test-only change does not alter the deployed Worker; production D1 integration and browser interaction remain open.

## Authenticated waiting-room owner controls (2026-12-14)

- Added a Worker-to-DO integration test with three accounts: a non-owner cannot transfer the host role; the owner transfers it to a connected member; the new owner kicks the former owner; the kicked account cannot rejoin; the new owner closes the room; and a third account cannot join the closed room.
- Full suite: 148 tests across 12 files passed. Typecheck, Worker syntax and diff check passed. Public-route coverage does not exercise physical WebSockets or production D1/DO behavior.

## Authenticated room WebSocket reconnect route (2026-12-14)

- Added a Worker-to-DO integration test using a Worker-style `WebSocketPair` shim. Two accounts connect through the authenticated public socket route, ready and start a Tiến Lên match; the guest's final socket closes, producing the server reconnect deadline; the same account reconnects through the public route before expiry.
- The test verifies the member reconnects, the deadline is cleared, and all private hands remain unchanged. Full suite: 149 tests across 12 files passed; typecheck, Worker syntax and diff check pass.
- The shim exercises route/authentication and DO reconnect transitions, not Cloudflare's network/socket implementation, a physical network fault, or production behavior. Those acceptance checks remain open.

## Cloudflare workerd integration test (2026-12-14)

- Added a separate Vitest suite running the Worker module under Cloudflare's local `workerd` runtime with simulated D1 and SQLite-backed Durable Objects; remote binding proxy is disabled. Test setup loads checked-in `schema.sql` into isolated local D1.
- Three accounts register through the Worker. The host creates a Tiến Lên room, a second account joins, both open actual workerd Durable Object WebSockets and ready, then the host starts a match. The test verifies the D1 room projection, 13 private cards and the rules version; rejects a non-member's private state request; aborts local DO instances and verifies the match ID/private hand recover unchanged; then seeds an expired turn deadline and invokes the real DO alarm helper to verify the turn advances.
- `npm test`: 149 tests across 12 files passed. `npm run test:workers`: 1 workerd integration test passed. Both run without production credentials or remote bindings. This is local runtime evidence; deployed staging, physical network failures, production alarm delivery, and production D1 behavior remain open.
