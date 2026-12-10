# Implementation roadmap

The master prompt explicitly asks for staged work. Do not mark later phases complete based on navigation or UI presence.

## P0 — audit and critical correctness

- [x] Compare current repository, production health/version, and deployment configuration; document evidence limits.
- [x] Enforce room-member access to private room state.
- [x] Add room READY/NOT_READY, broadcast it, and gate start on connected, ready members.
- [x] Make waiting/finished leave idempotent; transfer host deterministically; close empty rooms.
- [x] Add owner-only waiting-room close, notify connected members, expire abandoned waiting rooms, and clean closed/finished state after retention.
- [x] Add owner-only manual host transfer and waiting-room kick with rejoin denial and socket removal.
- [x] Separate active room membership from match seats; forfeit removes access, preserves the seat/turn, transfers owner if needed, and uses existing validated timeout actions.
- [x] Add Cloudflare approximate per-location rate limits for auth IPs, auth IP/name pairs, and room creation; deployment bindings confirmed, but live 429 behavior remains unverified.
- [x] Add and verify security headers/CSP for Worker responses and static assets; same-origin mutation guard remains in place. Live rate-limit responses, browser CSP review and penetration testing remain open release gates.
- [ ] Add Durable Object/D1 failure recovery and reconnect grace integration tests. Client transient-error restoration and socket retry are implemented; stale-tab/final-socket callbacks have DO tests, but reconnect grace policy and browser/network-fault integration remain open.

## P1 — multiplayer completion

- [ ] Define versioned RoomState, MatchState and MemberState transitions.
- [ ] Add disconnect grace, multi-tab behavior, invitation/private-room access and complete owner management. Multi-tab socket close handling has regression coverage; disconnect grace policy and end-to-end validation remain open.
- [ ] Add API integration tests for create/join/ready/start/play/pass/leave/host transfer/close/reconnect and races.
- [ ] Run four independent authenticated clients and record evidence.

## P2 — user systems

- [ ] Verify profile/history/social/invitation/notification/reward/admin APIs with owner and non-owner accounts.
- [x] Add server-side idempotency for mission claims, store purchases, and completed-round profile accounting; route and retry tests added. Broader account actions, password recovery and achievements still need review.
- [ ] Add chat only with moderation, mute, report and retention policy.

## P3 — experience

- [ ] Complete interaction, accessibility, responsive, loading, error, empty and reconnect states.
- [ ] Validate cards, animation and sound on real browser/device combinations.
- [ ] Remove UI-only navigation or connect each action to a tested API.

## P4 — operations

- [ ] Isolated staging D1/DO configuration and CI.
- [ ] Structured monitoring for auth/API/room/game/WebSocket errors, with secrets redacted.
- [ ] D1 backup/restore rehearsal; room cleanup/expiry reconciliation.
- [ ] Browser E2E and 10/25/50/100-player measurements before any capacity claim.
- [ ] Legal/product readiness review before public release.

Progress status: P0 has initial source-level fixes and unit tests; full release remains **PARTIAL**. See [release readiness](RELEASE_READINESS.md).
