# Room lifecycle test report

Date: 2026-12-10. Scope: pure room transition policies added to `src/game/roomLifecycle.ts` and the existing turn-cycle helper.

| Case | Automated result |
|---|---|
| Ready only for a room member while waiting | PASS (policy + DO integration) |
| Reject ready update after game begins | PASS (policy test) |
| Non-owner leaves without changing owner | PASS |
| Owner leaves and transfers to first connected member | PASS |
| Last member leaves and room closes | PASS |
| Duplicate leave is idempotent | PASS |
| Active-match leave forfeits membership but preserves participant seat/hand/turn; timeout action remains legal | PASS (policy + DO integration) |
| Start requires waiting, 2+ distinct members, connected and ready | PASS |
| All opponents pass for 2, 3, 4 and 5 seats; lead regains turn | PASS |
| Non-member room-state request receives 403 | PASS (DO integration) |
| Join same account twice does not duplicate a seat | PASS (DO integration) |
| Start is rejected until readiness and rejects duplicate start | PASS (DO integration) |
| Rate-limit wrapper handles missing, denied and failing bindings safely | PASS (unit) |
| Owner-only close, closed-room join denial and 24-hour state expiry | PASS (DO integration) |
| Manual owner transfer, waiting-room kick and kicked-member reconnect denial | PASS (policy + DO integration) |
| Kicked member receives removal event and socket closure | PASS (DO integration) |
| Owner forfeits in active match and transfers management without changing turn/roster | PASS (DO integration) |
| Abandoned waiting room expires, closes and later deletes its snapshot | PASS (DO integration) |
| An expired room rejects a late join before state mutation | PASS (DO integration) |
| Start checks connected/ready state in both member and seat rosters | PASS (policy + DO integration) |
| Cross-origin mutation and missing-origin rejection | PASS (unit) |
| Wrong-turn and non-owned-card plays do not mutate state | PASS (DO integration) |
| Legal play updates shared turn/table state | PASS (DO integration) |
| Simultaneous start attempts serialize to one success and one conflict | PASS (DO integration) |
| Old tab socket closes after replacement socket connects | PASS (DO integration; connected state stays true) |
| Final socket closes | PASS (DO integration; player and membership become disconnected) |
| Final socket close starts a single 60-second reconnect grace and schedules its Durable Object alarm | PASS (DO integration) |
| Reconnect during grace restores member connectivity and clears the deadline | PASS (policy + DO socket route integration) |
| Grace expiry removes a waiting member and transfers host; late request observes removal | PASS (DO integration) |
| Grace expiry during a match removes membership and forfeits without changing seat, hand or turn | PASS (DO integration) |
| Alarm processes an expired disconnected waiting member | PASS (DO integration) |`r`n| Member socket reconnect clears grace and updates its alarm | PASS (DO integration) |

Commands at initial P0 coverage: `npm test` (45 tests passed), `npm run typecheck`, `node --check worker.js`, `node --check app.js`, `git diff --check`, `npx wrangler deploy --dry-run`. Current suite after reconnect-grace work: 87 tests in 11 files; all listed checks pass.

Additional API-level checks now cover rejected cross-origin mutations, missing origin metadata, wrong-turn play, non-owned cards, legal turn advancement and concurrent start. Not covered: real D1 writes, failed D1 writes, duplicate concurrent HTTP mutations, authenticated multi-device WebSocket, invitation access, browser visuals, or production data. These remain NOT TESTED.

## Reconnect repair follow-up — 2026-12-10

- Fixed the client recovery path so transient fetch/network/5xx failures no longer erase the saved room code. Recovery retries with capped exponential backoff; only server responses confirming lost membership or a closed/missing room (403/404/410) discard the saved room reference. An expired session keeps the reference for after re-authentication.
- WebSocket reconnect no longer stops after eight attempts; it continues at a capped delay and emits a single recovery notice. A failed state sync after socket open invokes room restoration.
- Added Durable Object callback tests for stale-tab socket close and final-socket close. These verify server connectivity flags stay correct under tab replacement.
- Automated unit/DO suite at reconnect deployment: 71 tests; current suite is 72 after security-header tests. Syntax/typecheck/diff checks pass. Client retry timing and restore behavior have not been exercised in a real browser, and authenticated multi-device recovery/grace remains NOT TESTED.

## Reconnect grace follow-up — 2026-12-10

- Final socket loss starts a server-side 60-second deadline. A replacement tab/socket suppresses disconnect handling for the old socket; a successful member socket reconnect clears the deadline.
- Grace expiry removes waiting membership and applies deterministic host transfer, or forfeits active match membership while preserving the match seat/hand/turn. The existing 10-second turn alarm continues independently.
- Lobby/table UI shows a reconnect countdown and a recoverable connection notice.
- Added unit and direct Durable Object tests for grace scheduling, restore, waiting expiry/owner transfer, active expiry/seat preservation, and alarm handling. Current test suite: 87 tests (11 files).
- Independent-browser reconnect, client timing/visual behavior, Cloudflare alarm delivery under network faults and D1 failure reconciliation remain NOT TESTED.

## Durable Object / D1 projection recovery — 2026-12-10

- Room snapshots and a pending D1 projection marker are persisted in DO storage before the D1 room-directory upsert.
- Injected D1 failure leaves the authoritative room state intact, records a retry deadline and alarm, and a later alarm successfully projects the latest room status/member snapshot and clears the pending marker.
- Injected DO snapshot failure rejects creation before any D1 projection write.
- Current suite: 89 tests in 11 files. Live Cloudflare D1 outage/alarm delivery, the narrow failure window around the final storage/alarm scheduling, and reconciliation after prolonged platform outages remain unverified.
