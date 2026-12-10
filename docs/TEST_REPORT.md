# Test report — full-product P0 slice

Date: 2026-12-10. Branch: `feature/full-product-completion`.

## Automated evidence

- Current `npm test`: 97 tests passed in 11 files. Historical P0-phase coverage is retained below; tests added later cover reconnect grace, D1 projection failure/retry, public room action authorization, admin room-close audit outcomes, room invitation block enforcement and its claim race, CSP headers, auth/session and profile routes. Browser E2E evidence is documented separately below and is not included in this Vitest count.
- `npm run typecheck`: strict TypeScript check passed for game engines, turns, shuffle and room lifecycle helpers.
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
- Local Chromium E2E with two independent browser contexts: create/join a Sâm room by exact code, ready/start, enable and submit Báo Sâm on one client and Không Sâm on the other, verify both controls close, both 10-card hands remain, both clients show the selected Sâm caller and no `pageerror` occurs. The choice window resolved in under one second after the controls appeared. This is local runtime evidence, not production acceptance.
- Local Chromium E2E with five independent browser contexts: create a 5-seat Sâm room, join by exact code, ready all five, start and resolve mixed Sâm decisions; all clients showed four opponents, private 10-card hands and identical caller state. The caller then played a single; all five rendered the same card and play, only the caller hand fell to 9, and no `pageerror` occurred. This does not verify physical devices or production authentication.
- Local Chromium reconnect E2E with two accounts: start a Tiến Lên room with 13-card private hands, take one context offline and reload it to close its active socket, verify the other client sees the reconnect deadline, restore network and reload in the same browser session, then verify room re-entry, cleared disconnect marker and all 13 cards retained. No `pageerror` events. This tests browser offline/reload behavior, not a physical router outage or production network path.
- Local Chromium account E2E with separate browser contexts: register on context A, log in to the same account on context B, log out only A, reload B and confirm its session remains valid. No `pageerror` events. This verifies local D1 session behavior but not physical devices or production D1.
- Admin room-close tests cover required reason validation, intent-before-DO audit, applied/rejected/uncertain outcomes, and DO duplicate-close rejection. Browser interaction and live D1 failures remain untested.
- Profile route tests cover private profile/history auth, caller-only profile edits, invalid display-name rejection, history owner scoping, public achievements and whitelisted leaderboard sorting. The database is a route fake, not live D1.
- Logout UI now confirms and completes room leave/forfeit before ending the session; this browser interaction has syntax review but no automated browser acceptance.

## Not tested

- Live D1 writes and Cloudflare alarm delivery/reconciliation during real D1/DO outages. Local injected D1/DO projection failures are covered above.
- Three-client combination, physical devices, real router/network-fault behavior, or races across production requests. Local Chromium covers two- and four-client Tiến Lên and five-client Sâm WebSocket synchronization. The 60-second server reconnect grace has unit and local Durable Object handler coverage, with a separate two-context offline/reload/reconnect browser run.
- Production account mutations, mobile rendering, visual/keyboard/screen-reader acceptance, 20-game run, security penetration, backup/restore, stress/load/cost.

Chromium Playwright was available through the local Python environment and used for the local multi-context scenarios above. No physical-device, production-authenticated browser, or accessibility lab was available. A `200` HTTP health response is not a substitute for those checks. See `ROOM_LIFECYCLE_TEST_REPORT.md` and `RELEASE_READINESS.md`.
