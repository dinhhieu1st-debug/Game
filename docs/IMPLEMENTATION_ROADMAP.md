# Implementation roadmap

The master prompt explicitly asks for staged work. Do not mark later phases complete based on navigation or UI presence.

## P0 — audit and critical correctness

- [x] Compare current repository, production health/version, and deployment configuration; document evidence limits.
- [x] Enforce room-member access to private room state.
- [x] Allowlist public room actions so internal DO operations cannot be invoked through caller-controlled room paths; regression test confirms room overwrite action is denied before reaching the DO.
- [x] Add room READY/NOT_READY, broadcast it, and gate start on connected, ready members.
- [x] Make waiting/finished leave idempotent; transfer host deterministically; close empty rooms.
- [x] Add owner-only waiting-room close, notify connected members, expire abandoned waiting rooms, and clean closed/finished state after retention.
- [x] Add owner-only manual host transfer and waiting-room kick with rejoin denial and socket removal.
- [x] Separate active room membership from match seats; forfeit removes access, preserves the seat/turn, transfers owner if needed, and uses existing validated timeout actions.
- [x] Add Cloudflare approximate per-location rate limits for auth IPs, auth IP/name pairs, and room creation; bindings and local Worker 429 thresholds (IP 30, IP/name 8) are verified. Production/distributed behavior remains unverified.
- [x] Add and verify security headers/CSP for Worker responses and static assets; same-origin mutation guard remains in place. Live rate-limit responses, browser CSP review and penetration testing remain open release gates.
- [x] Persist room/match state and a pending D1 directory projection marker in Durable Object storage before syncing D1; retry transient D1 projection failures with capped exponential backoff (5s–5m) from the room alarm and on the next room request. Failure-injection tests cover repeated D1 outage/recovery and DO storage failure before D1 writes.
- [ ] Verify alarm delivery/reconciliation during production-like D1 outages and real browser/network faults. Final marker/alarm-write failure now has bounded retry plus request-time alarm reconciliation, covered by Durable Object failure-injection tests; production alarm delivery remains unverified.

## P1 — multiplayer completion

- [x] Persist per-action request IDs and fingerprinted replay receipts with play/pass/Sâm state transitions; retries reuse actionId and matchId. DO tests cover concurrent duplicate, lost-response retry after deadline, altered payload, old match, outsider and failed authoritative write. Browser/network-fault acceptance remains open.
- [ ] Complete the authoritative RoomState, MatchState and MemberState migration. Durable Object persistence validates explicit model transitions and mirrors compatibility `status`; `starting` maps to `IN_GAME/DEALING`, and an abandoned deal rolls back to `READY/CREATED`. Start requires persisted startable states; join, rematch, Sâm decision, play and pass now check both compatibility and persisted phases when models exist, with legacy fallback. Readiness/disconnect/reconnect/leave/forfeit/kick persist explicit member states. Alarm, expiry, directory projections and additional routes still use compatibility status; migrate remaining handlers and prove transition parity before completion.
- [x] Persist stable seatIndex/currentTurnPlayerId; track roomVersion/stateVersion, matchId and rulesVersion. Legacy Durable Object rooms migrate on access/alarm without changing their expiry. Automated migration, reordered-seat, turn/pass, host succession and match-start tests pass.
- [x] Share Sam Bac/Tien Len classification, beating and settlement rules across server and browser; use shared engines for online client move affordances and offline practice. Unit/facade checks pass; interactive browser UI acceptance is still open.
- [ ] Invitation/private-room authorization and waiting-room owner controls now have authenticated Worker-to-DO route coverage. Same-account multi-tab reconnect has local browser acceptance, and a Worker-style socket shim tests authenticated reconnect route, grace clearing and hand retention. Real network-fault recovery, active-match owner management and production socket acceptance remain open. Final-socket detection and 60-second reconnect grace have DO regression coverage.
- [ ] Extend authenticated Worker-to-DO API integration coverage: create/join/ready/start/play/pass/active-leave, owner transfer/kick/close now run through public routes with multiple accounts. Tests verify forfeited seat retention, kicked-user rejoin denial, and closed-room join denial. Reconnect and concurrent lifecycle races still need equivalent public-route tests.
- [x] Push room-directory changes to connected lobby clients through an authenticated global Durable Object WebSocket; retain capped polling fallback and retry failed directory notifications. Local two-client browser acceptance passed.
- [x] Run four independent authenticated clients and record local Chromium evidence for Tiến Lên room start, private hands, seat visibility and synchronized opening play. Physical-device and production acceptance remain open.
- [x] Run three independent authenticated clients and record local Chromium evidence for Tiến Lên room start, private hands, seat visibility and synchronized opening play. Physical-device and production acceptance remain open.

## P2 — user systems

- [ ] Verify profile/history/social/invitation/notification/reward/admin APIs with owner and non-owner accounts.
- [x] Add server-side idempotency for mission claims, store purchases, and completed-round profile accounting; route and retry tests added. Authenticated password change uses a guarded batch; the profile now lists active login sessions and can revoke all other sessions while retaining the current one. Password recovery, per-session device identity/revocation and achievements remain open.
- [ ] Add chat only with moderation, mute, report and retention policy.

## P3 — experience

- [ ] Complete interaction, accessibility, responsive, loading, error, empty and reconnect states.
- [ ] Validate cards, animation and sound on real browser/device combinations.
- [ ] Remove UI-only navigation or connect each action to a tested API.

## P4 — operations

- [ ] Isolated staging D1/DO configuration and CI. CI now runs an offline local workerd suite against simulated isolated D1/DO bindings; separately deployed staging resources and production-like cloud acceptance remain open.
- [ ] Structured monitoring for auth/API/room/game/WebSocket errors, with secrets redacted.
- [ ] D1 backup/restore rehearsal; room cleanup/expiry reconciliation.
- [ ] Browser E2E and 10/25/50/100-player measurements before any capacity claim.
- [ ] Legal/product readiness review before public release.

Progress status: P0 has initial source-level fixes and unit tests; full release remains **PARTIAL**. See [release readiness](RELEASE_READINESS.md).
