# Deployment version audit

Audit date: 2026-12-10.

| Item | Observed value | Evidence / limitation |
|---|---|---|
| Production URL | `https://ame.dinhhieu1st.workers.dev/` | Public HTTP GET returned 200 before this audit's changes. |
| Health endpoint | `/api/health` | Returned 200 and `{"ok":true}`. |
| Cloudflare Worker | `ame` | `wrangler.jsonc`, Wrangler deployment listing. |
| Worker entry | `worker.js` | Wrangler configuration. |
| Assets | repository root | Wrangler static asset binding `ASSETS`. |
| D1 | `game-db` | Database ID is configured in `wrangler.jsonc`; no data query performed. |
| Durable Object | `GameRoom` via `ROOMS` | Configured in Wrangler. |
| Last observed production version before this phase | `aa02a82b-cee4-4b92-91ff-fcbe1da3f9bc` | `npx wrangler deployments list`; 100% traffic. |
| Source SHA reported by Cloudflare | unavailable | Deployment source shown as `Unknown`; no build provenance in repo. |
| Git baseline | `5b858f0` | Branch `feature/premium-game-platform` immediately before starting this work. |
| Working branch | `feature/full-product-completion` | Created from the observed baseline. |

The public site and current source are checked as separate evidence. A successful health response does not prove account, room, WebSocket, or gameplay mutations work. After a verified deployment, append the resulting Cloudflare Version ID and HTTP smoke results here; do not imply that Version IDs are Git commits.

## Deployment recorded — 2026-12-10

- Git commit deployed: `3f7876c` on `feature/full-product-completion`.
- Cloudflare Worker Version ID: `4aecd13a-c565-44ec-8bc2-90de72e2098a` (Wrangler reported upload and deployment success).
- Production `/api/health`: HTTP 200, `{"ok":true}`.
- `/index.html?verify=2`: returned the lifecycle HTML, including readiness and leave confirmation dialog; cache-busting JS/CSS returned code containing their corresponding changes.
- `/` initially returned an older cached HTML response. A cache-busting `/index.html` request returned the deployed version. Use a hard refresh or open `/index.html` if a browser continues serving the old shell.
- Deployment listing reports Source Unknown, so version-to-Git provenance is based on the immediately preceding local deploy command, not Cloudflare metadata.
- No authenticated two-device browser E2E was possible in this environment; see the lifecycle test report.

## Security/gameplay follow-up deployment — 2026-12-10

- Commit: `9f22ce1` on `feature/full-product-completion`.
- Cloudflare Worker Version ID: `261d3d60-d356-4827-a409-640b8783994d`.
- Added same-origin checks for API mutations, legal/wrong-turn/non-owned-card play integration tests, and serialized concurrent start coverage; 36 automated tests pass.
- Production `/api/health` returned `{"ok":true}`. A POST to `/api/logout` with `Origin: https://attacker.example` returned 403; the same request from the production origin returned 200. No authenticated account or game data was changed by this smoke check.
- Cache-busting `/index.html` contains readiness and leave-dialog markup; cache-busted `app.js` contains the updated room interaction.
- Cloudflare still reports deployment source as Unknown. This version-to-commit association is based on the successful immediately preceding Wrangler deploy command.

## Room owner/expiry deployment — 2026-12-10

- Commit `fac5156` deployed as Cloudflare Worker Version ID `c47cea66-b495-4f79-a2ea-92a4635c195c`.
- Production `/api/health` returned `{"ok":true}`. Cache-busted HTML and JS include owner-only close controls, closed-room client handling and the close API call.
- No production room was created, closed or otherwise mutated for this smoke check.
- Local suite: 39 tests pass, including owner authorization, join denial after close and Durable Object retention expiry.

## Owner controls deployment — 2026-12-10

- Commit `736f648` deployed as Cloudflare Worker Version ID `88af6c60-5adb-44c0-a045-ee38f6ec8a3f`.
- Production health returned `{"ok":true}`. Cache-busted HTML and app JS contain the owner close, transfer, kick and removal-notification controls.
- Local tests: 42 pass, including role enforcement, kicked-member rejoin denial and WebSocket removal notification/close behavior.
- No production account or room was mutated for this check. Browser multi-device acceptance remains outstanding.

## Active forfeiture / membership deployment — 2026-12-10

- Backend and room lifecycle commit: `654d3a8` (`Separate room membership from forfeited match seats`).
- Browser cache refresh commit: `e3ae0eb` (`Refresh browser cache for forfeit controls`).
- Cloudflare Version ID currently serving 100% traffic: `2c4de69a-1730-4442-93b7-dd1ef482c6ea`.
- Production `/api/health` returned `{"ok":true}`; cache-busted HTML contains the leave control/dialog and references `app.js?v=room-forfeit-20261210`; that JS was fetched and contains the active-leave handler.
- No production account or match was mutated for smoke testing. Automated coverage: 45 tests pass, including DO policy, active forfeiture, ownership succession, timeout action, room expiry, and access denial.
- Cloudflare deployment metadata still reports Source Unknown; association to commits is based on the completed local Wrangler deploy commands.
- Independent authenticated browser testing across devices remains outstanding.

## D1 invitation schema repair — 2026-12-10

- Audit found the invitation API in Worker code but no invitation-table migration in the production migration history. The base `schema.sql` contained the table, which had hidden the deployment gap for fresh schema installs.
- Added `migrations/0008_room_invitations.sql`; local D1 accepted all three statements. Applied the migration to production database `game-db` (ID `075e7398-3ec5-4598-8e13-17b01053b05a`). Wrangler reports `0008_room_invitations.sql` successful and no migrations pending.
- Worker code did not change, so no Worker deployment was needed. Production `/api/health` remained `{"ok":true}`. No invitations or player rows were created or modified for verification.
- A read-only query of production `sqlite_master` confirmed the application tables declared by `schema.sql` are present, including `invitations`, `friends`, `friend_requests`, `blocked_users`, `notifications`, `mission_claims`, `player_profiles`, `game_history`, `admin_roles`, and `admin_logs`. This checks table presence only, not every column or endpoint behavior.
- Full automated suite: 45 tests pass; strict typecheck and Wrangler deploy dry-run pass. Authenticated invitation create/accept/decline still needs end-to-end testing.

## Invitation consistency repair — 2026-12-10

- Added a partial unique index for pending invitations per sender, recipient and room. A read-only preflight found zero duplicate pending groups; migration `0009_unique_pending_room_invites.sql` applied successfully to production D1.
- Invitation and notification rows are now written in one D1 batch. Duplicate submissions return 409, and an invitation can be retried after room admission fails. Route-module tests cover duplicate submission, batch failure and retry behavior.
- Worker source commit `44c1ec7` (`Harden room invitation consistency`) deployed as Version ID `3e329d72-a86b-4123-86e0-c00a395d21ee`.
- Production `/api/health` returned `{"ok":true}`; unauthenticated `GET /api/invitations` returned 401 as expected; Wrangler reports no pending D1 migrations. No production invite or account was created or changed.
- Full automated suite: 48 tests pass; strict typecheck and deploy dry-run pass. Tests exercise the invitation route module with a fake D1/DO boundary, not authenticated browser sessions against production.

## Friend request race repair — 2026-12-10

- Commit `c46f667` makes a declined friend request resendable, saves a new request and notification in a D1 batch, and creates mutual friend rows only if the pending-to-accepted compare-and-set succeeds.
- Tests cover resend after decline, mutual friend creation on acceptance, a decline/block race that must not create friendship, and duplicate pending requests. SQLite execution of the same conditional D1 batch statements passed; total Vitest suite: 52 tests.
- Cloudflare Version ID `1a073ba6-ef0e-43b1-a50b-11eff68263ce` is serving the Worker. Production health returned `{"ok":true}`; unauthenticated `/api/friends` returned 401. No production social records were changed.
- Authenticated two-account browser E2E remains outstanding; broader search/block/remove/notification and account lifecycle flows still need verification.

## Friend block/decline race follow-up — 2026-12-10

- Commit `bd075ec` makes a decline report a conflict if acceptance already won, and guards both friendship inserts against a block committed between request acceptance and relation creation.
- Added tests for accept-vs-decline and accept-vs-block; total Vitest suite: 54 tests pass. Strict typecheck, syntax checks, diff check and Wrangler dry-run pass.
- Cloudflare Version ID `4a4d7349-6ba6-4709-b473-9945200cf3d2` is serving the Worker. Production health returned `{"ok":true}`; unauthenticated `/api/friends` returned 401. No production account/social records were mutated.

## Social ownership and moderation test coverage — 2026-12-10

- Commit `80647ef` adds route/Worker-boundary tests for friend lists, blocked-player search, block/unblock/remove semantics, notification ownership/read actions, and report validation/insertion.
- Total suite: 61 tests pass. D1 local schema executed successfully; direct SQLite checks verified parameterized block/remove and notification owner predicates. Strict typecheck, syntax checks, diff check and deploy dry-run pass.
- Cloudflare Version ID `f5ab965b-a380-4793-b102-e5401d90b672` is serving the Worker. Production health returned `{"ok":true}`; unauthenticated `/api/notifications` returned 401; no D1 migration is pending. No production account or social data was modified.
- These tests use route/module fakes and local SQL semantics, not authenticated two-browser acceptance. Profile, rewards, admin, auth lifecycle, and multiplayer E2E remain open.

## Atomic rewards and round accounting — 2026-12-10

- Commit `c8404b8` makes mission claim + XP/style points/notification one D1 batch, and store inventory insertion + point debit one guarded D1 batch. Completed-round history insertion + per-player stat update is atomic and duplicate-safe; partial multi-player retries do not double-credit earlier seats.
- Added reward and completed-round retry tests. Full suite: 66 tests pass. SQLite executed equivalent `changes()`-guarded batch sequences and verified duplicate claims/purchases and idempotent history accounting. Typecheck, syntax, diff and Wrangler dry-run pass.
- Cloudflare Version ID `37f5d06d-d2c2-4279-a34e-c829538cf802` is serving the Worker. Health returned `{"ok":true}`; unauthenticated `/api/missions` returned 401. No production account/currency/inventory was changed and no schema migration was needed.
- Authenticated D1 concurrency/failure injection and browser acceptance remain unverified.

## Admin moderation idempotency — 2026-12-10

- Commit `56167ac` applies suspend/unsuspend and report status transitions with conditional updates and matching audit-log writes in the same D1 batch. User suspension also revokes active sessions atomically. Repeated transitions return a conflict and do not duplicate audit records.
- Added admin route tests for anonymous/non-admin access, self-suspension, session revocation, duplicate suspend/unsuspend and report status transitions. The equivalent D1 batch behavior was exercised with SQLite; total suite: 69 tests pass. Strict typecheck, syntax checks, diff check and Wrangler dry-run pass.
- Cloudflare Version ID `237023d3-38ad-4424-aaec-2f199c5404c9` is serving the Worker. Production `/api/health` returned `{"ok":true}`. No production account or moderation record was changed. Full authenticated admin UI/D1 acceptance and room-close behavior remain open.

## Client reconnect recovery — 2026-12-10

- Commit `a016faa` preserves the client room reference after transient restore failures, retries restore with capped backoff, and no longer stops WebSocket retries after eight attempts. Confirmed lost membership/room responses still clear stale local references.
- Added regression tests for stale old-tab socket closure and final-socket disconnect semantics. `npm test`: 71 tests pass; typecheck, Worker/app syntax, diff check and Wrangler dry-run pass.
- Cloudflare Version ID `e8fc1607-8ba6-42c3-8b03-38112314e42c` is serving the Worker. Production health returned `{"ok":true}`; `/app.js` returned 200 and contained the recovery code. No production D1 data was modified.
- Browser fault injection and authenticated multi-device reconnect remain untested; this deployment does not close the reconnect E2E release gate.

## CSP and static asset security headers — 2026-12-10

- Commits `46e8d27` and `42bb8e4` add a Worker response security-header wrapper and Cloudflare `_headers` configuration. The static asset rule is needed because Cloudflare can serve assets without invoking the Worker.
- Production version `d8445ca5-347d-431e-85b0-5d4e0fbbf912` was checked: `/`, `/app.js`, and `/api/health` returned HTTP 200. CSP, `X-Frame-Options`, and `X-Content-Type-Options` were present on the expected static/API responses.
- Local suite: 72 tests pass, including Worker header assertions and `_headers` configuration checks. Syntax/typecheck/diff and Wrangler dry-run pass. No production data was modified.
- Browser CSP violation review and penetration testing remain unperformed.

## Authentication/profile coverage and room-aware logout — 2026-12-10

- Commit `654d3b1` makes logout complete a confirmed room leave/forfeit before revoking the session. If leave fails transiently, logout is cancelled and room state remains available for retry; if logout fails after successful leave, the user remains signed in but accurately out of the room.
- Added auth Worker tests covering registration/hash/cookie, login, session reuse on a second request, logout invalidation and CSRF; added profile/history/public-profile/leaderboard route tests. They use D1 fakes. Total suite: 80 tests.
- Production version `cd422820-09ae-4f53-8d6f-28cace7f4003`: `/` and versioned `/app.js` returned 200, updated logout handler was present, `/api/health` returned 200, and unauthenticated `/api/me` returned 401. No production account/session or D1 data was changed.
- Signed-in browser logout/forfeit, real cross-device sessions and live D1/rate-limit behavior remain unverified.

## Server reconnect grace — 2026-12-10

- Commit `a7b09d6` adds a 60-second reconnect grace after the final room socket closes. Reconnection restores the member and clears the deadline; expiry removes a waiting seat/transfers host or forfeits active membership while preserving match seat, hand and turn. The existing 10-second turn clock continues.
- Added lifecycle policy and direct GameRoom tests for deadline scheduling, waiting expiry/late-request enforcement, active expiry/seat preservation and alarm handling; UI renders reconnect countdowns. Local suite: 87 tests in 11 files; typecheck, syntax, diff check and Wrangler deploy dry-run pass.
- Cloudflare Version ID `46543695-a3b8-4109-9ca2-ffe9a7706a5c` is serving production. `/` and `/app.js?v=reconnect-grace-20261210` returned 200; page, asset and health API include CSP. `/api/health` returned `{"ok":true}` and unauthenticated `/api/me` returned 401.
- Independent authenticated browser/network-fault testing and D1 failure/reconciliation remain unverified.

## Durable Object / D1 projection recovery — 2026-12-10

- Commit `c8a4c63` persists the authoritative room snapshot with a pending D1 projection marker, retries directory updates from the alarm and on subsequent room requests, and keeps the D1 projection behind an authoritative DO storage write.
- Failure-injection tests cover D1 failure followed by successful alarm retry and DO storage failure before the D1 write. Local suite: 89 tests; typecheck, syntax, diff check and Wrangler dry-run pass.
- Cloudflare Version ID `20df98b3-a30b-4858-9107-760e8eaf6d1e` is serving production. `/` and cache-busted `/app.js` returned 200; `/api/health` returned `{"ok":true}`; unauthenticated `/api/rooms` returned 401; CSP remained present on page, asset and API responses.
- No live D1 outage was induced. Real Cloudflare alarm retries, prolonged outage reconciliation and cross-browser gameplay remain unverified.

## Public room action allowlist — 2026-12-10

- Commit `aedf9fc` blocks caller-selected internal DO actions from `/api/rooms/:code/:action`; authenticated regression coverage proves `r-create` is denied before any Durable Object call.
- Cloudflare Version ID `1b881df7-fd21-45ae-b4b0-d3e44309c109` is serving production. Health and page returned 200 with CSP; the unauthenticated internal route returned 401. No authenticated destructive request was sent to production.

## Bounded D1 projection retry — 2026-12-10

- Commit `9198f76` adds a durable capped exponential retry schedule (5 seconds to 5 minutes) for transient room-directory D1 failures. Fault-injection coverage verifies the delay increases after repeated failure and that the eventual upsert clears its pending retry state.
- Cloudflare Version ID `11ca1615-ff65-4b05-9869-976b93da1756` is serving production. Page and `/api/health` returned 200 with CSP; unauthenticated room API returned 401. No live D1 outage was induced.

## Admin room-close reason and audit outcomes — 2026-12-10

- Commit `b180e40` requires a 10–500 character reason before room closure, records an audit intent before calling the Durable Object, records applied/rejected/uncertain outcomes, and rejects repeated DO closure requests. The admin UI collects the reason in a dialog and displays audit details.
- Local verification: 94 tests in 11 files, strict typecheck, Worker/app/admin UI syntax checks, `git diff --check`, and Wrangler deploy dry-run all pass.
- Cloudflare Version ID `b7e69c70-bf1d-4eb9-89d3-61375cf02f8a` is serving production. `/` and `/api/health` returned 200; page and API responses include CSP; unauthenticated room state returned 401. No authenticated admin request or production room mutation was performed.
- Browser interaction and live D1 audit failure behavior remain unverified because no integrated browser session was available; intent rows remain if outcome recording fails.

## Room invitation block enforcement — 2026-12-10

- Commit `b5da862` rechecks mutual block state when an invite is accepted, before changing invitation status or calling the room Durable Object. Regression coverage verifies a blocked invitation stays pending and no room join occurs.
- Local verification: 96 tests in 11 files, strict typecheck, relevant syntax checks, `git diff --check`, and Wrangler deploy dry-run passed.
- Cloudflare Version ID `bb733009-aceb-44ef-ae6d-e1e6ff2bd409` serves production. `/` and `/api/health` returned 200 with CSP; unauthenticated `/api/invitations` returned 401. No production account or invitation was mutated.
- Authenticated multi-account browser flow and cross-service block/accept races remain unverified.

## Atomic room invitation block check — 2026-12-10

- Commit `b230758` makes the pending-to-accepted D1 update conditional on no mutual block existing at claim time, closing the race between the initial policy check and invitation claim. A failure rechecks block state and does not call the room DO.
- Local verification: 97 tests in 11 files, strict typecheck, syntax checks, `git diff --check`, and Wrangler deploy dry-run passed.
- Cloudflare Version ID `8c67b526-8e18-43da-94d9-fc9cb5f3defc` serves production. `/` and `/api/health` returned 200 with CSP; unauthenticated `/api/invitations` returned 401. No production invitation was mutated.
- A block written after the acceptance claim is ordered after that claim; authenticated browser and live D1 concurrency acceptance remain outstanding.

## Authenticated profile refresh and two-client gameplay smoke — 2026-12-10

- Commit `5577388` fixes a global-name collision where `window.refreshProfile` recursively called itself after replacing the global `refreshProfile` binding. The HTML cache-busts the corrected profile module.
- Local Chromium E2E used two separate browser contexts against Wrangler local Worker, D1 and Durable Object: account registration, room creation/join, ready/start, private 13-card hands, opening 3♠ play and synchronized table/hand counts all passed with no page errors.
- Local verification: 97 tests in 11 files, strict typecheck, JavaScript syntax checks, `git diff --check` and Wrangler deploy dry-run passed.
- Cloudflare Version ID `854a82a5-8483-4c08-8f1c-31ff5cbd6c70` serves production. `/` and cache-busted `/profile.js` returned 200; HTML references the new query; `/api/health` returned 200; CSP is present. Authenticated production gameplay was not performed.

## Sâm decision UI state propagation — 2026-12-10

- Commit `f529849` forwards the per-session `samDecision` from the Worker response into the room view consumed by `round.js`; previously `undefined !== null` kept both choice buttons disabled until the server's 10-second window expired. The app bundle URL is cache-busted.
- Local Chromium E2E with two independent contexts created/joined the exact Sâm room, readied and started, selected Báo Sâm / Không Sâm, and verified the window closed on both clients with ten cards retained, identical caller status and no page errors (choice flow under one second).
- Local verification: 97 tests in 11 files, strict typecheck, app/round syntax checks, diff check and Wrangler deploy dry-run passed.
- Cloudflare Version ID `6a912fe4-3c71-40bf-9a3e-a0b655e66d37` serves production. `/`, cache-busted `/app.js`, and `/api/health` returned 200; CSP is present. Authenticated Sâm play on production and three-to-five-client acceptance remain open.


## Room lobby discovery deployment ? 2026-12-10

- Git commit deployed: `9de38ac` (`Add searchable room lobby and join dialog`).
- Cloudflare Worker Version ID: `1d912e56-c302-4b70-8718-4d770bf27d19`; Wrangler reported successful asset upload and 100% deployment.
- Production `/`, `/api/health`, cache-busted `/app.js?v=room-lobby-filters-20261210`, and `/premium.css?v=room-lobby-filters-20261210` returned HTTP 200.
- Production HTML contains room search/filter, explicit refresh and the room-code dialog. The served JS contains accent normalization and no native `prompt()` call. CSP is present.
- No production account or room was mutated. Local Chromium verified room game filters, accent-insensitive name/code search, lowercase join-code entry, keyboard focus/Escape and 375px layout.
- Wrangler reports source as Unknown; version-to-commit attribution is based on the immediately preceding deploy command. No production-authenticated gameplay was exercised.


## Invitation-gated private rooms deployment ? 2026-12-10

- Git commit deployed: `dd00fd5` (`Add invitation-gated private rooms`).
- Cloudflare Worker Version ID: `c586b05e-ad99-45d3-adc0-02b437fcd676`; Wrangler reported successful asset upload and deployment.
- Production `/` (after edge asset refresh), `/api/health`, cache-busted `/app.js?v=private-room-invites-20261210`, and `/premium.css?v=private-room-invites-20261210` returned HTTP 200. HTML includes `roomVisibility`; JS includes the new visibility display and payload. CSP/security headers are present.
- The first immediate root request returned the preceding HTML from edge cache; a cache-busted request and subsequent root revalidation showed the new HTML, after which root returned `roomVisibility`. No production account, room or D1 data was mutated.
- Local automated suite: 99/99 tests in 11 files; typecheck, syntax, diff check and Wrangler dry-run pass. Local browser E2E was blocked because the existing Wrangler D1 state fails bootstrap at migration 0002 (`duplicate column name: game_type`); clean-database three-account browser acceptance remains open.


### Follow-up local acceptance evidence

- The isolated clean-database Chromium/Edge E2E described in `TEST_REPORT.md` subsequently passed using an independent persistence directory initialized from `schema.sql`; it did not touch the stale `.wrangler/state` database or production. The temporary profile and isolated persistence were removed after test cleanup.


## Push-based public room lobby deployment (2026-12-10)

- Git commit deployed: `4cbfb4e` (`Add realtime public room lobby updates`). The release adds Durable Object migration `v2` for `RoomLobby` and the `LOBBY` binding.
- Cloudflare Worker Version ID: `52b31778-c98f-48ae-a957-c24459a440d5`; Wrangler reported successful asset upload and deployment.
- Production smoke: versioned `/` and `/app.js?v=global-lobby-push-20261210` returned 200 and contain the lobby socket/version references; `/api/health` returned 200 with the expected healthy response and CSP. Unauthenticated `/api/lobby/socket` returned 401. An invalid raw upgrade request was rejected at the edge with 400; this is not treated as authentication evidence.
- Local Edge E2E with two authenticated accounts observed a new public room in a second open lobby in 221ms; the next private room remained absent. Unit/integration suite: 104 tests passed; strict typecheck, JavaScript syntax checks, diff check and Wrangler dry-run passed.
- No production account, room, or D1 data was mutated. Authenticated production WebSocket fan-out, reconnection under network faults, and capacity/load behavior remain unverified.


## Password-change release — 2026-12-11

- Source commit `fcfd71d` is deployed to Worker `ame`, Version ID `351f45e6-d7dc-4bc3-848b-65b445044a2e`; CI run `48746670142` passed.
- Production account smoke passed for password update, retained current session, revoked second session, old-password rejection and new-password login. The unique temporary account was deleted and remote D1 confirmed no matching user remained.
- The production Worker and static assets still require separate authenticated browser/multi-device acceptance; release remains partial.

## Account session management — 2026-12-11

- Source commit `0f55542` is deployed to Worker `ame`, Version ID `82e59e9f-d9b6-4cc1-b5d1-84370abd0f40`; CI run `48755834433` passed.
- Production smoke listed two sessions without exposing token identifiers, marked the current session, revoked only the other session, confirmed the current session remained valid and repeated revocation was a no-op. The temporary test account was deleted and remotely verified absent.
- `/api/health`, `/index.html`, the versioned `profile.js`, and `profile.css` returned HTTP 200. Browser UI acceptance remains open because no browser instance was available.

## Persisted room-start state gate — 2026-12-14

- Source commit `3c554fb` deployed to Worker `ame`, Version ID `793faff1-8b70-4a62-b45f-37935c5431c4`; CI run `49183902406` passed.
- Production `/` and `/api/health` returned 200, unauthenticated `/api/rooms` returned 401, and `/worker.js` returned 404. The start-state mismatch rejection is verified by the local GameRoom DO integration test; no synthetic production room was created.

## Explicit state-transition persistence — 2026-12-14

- Source commit `1b9778c` deployed to Worker `ame`, Version ID `f7f86120-ef27-4af2-aa36-be1ade3970a8`; CI run `49185151156` passed.
- Local DO integration verifies explicit `READY→IN_GAME/DEALING` state persistence, legacy status mirroring, persisted-state start denial, and rollback from an abandoned dealing phase. The full test suite passed 139 tests.
- Production `/` and `/api/health` returned 200, unauthenticated `/api/rooms` returned 401, and `/worker.js` returned 404. No synthetic room or invalid transition was created in production; most route handlers still use compatibility status.
