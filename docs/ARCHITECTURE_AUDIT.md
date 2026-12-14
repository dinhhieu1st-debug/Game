# Architecture audit

## Current request/state flow

```text
Browser static UI
  ├─ account/profile/social/reward/admin HTTP routes ──> Cloudflare Worker ──> D1
  └─ room actions + WebSocket ──> Worker auth/router ──> one GameRoom Durable Object per room
                                                       ├─ authoritative hand/turn/trick in DO storage
                                                       ├─ turn and Sâm decision deadlines via DO alarm
                                                       └─ room index/history metadata in D1
```

The Worker serves static assets and authenticates room actions from the HTTP-only session cookie. Durable Object methods are serialized through a per-instance promise queue. The client sends card selections; the server validates ownership, combination, turn and active rules before changing state. WebSocket snapshots are player-specific through `playerView`.

## Strengths observed

- Password hashes and session records are server-side; the browser receives a Secure, HttpOnly session cookie.
- Authentication and room creation now use Cloudflare Rate Limiting bindings; the configured simple limits are approximate per location, not a strict global quota.
- Room gameplay state is owned by the Durable Object rather than client local storage.
- The public room action router now allowlists client actions, keeping internal Durable Object operations such as room creation and administrative close inaccessible through user-controlled action paths.
- D1 access uses prepared statements in the inspected modules.
- Room state changes increment `stateVersion`; turn timers use Durable Object alarms.
- D1 room metadata has explicit lifecycle timestamps and a visibility column.
- Game engines and game variants have separate rule modules.

## Gaps and risks

- Room/match/member models now validate explicit persisted transitions; explicit model changes are mirrored to compatibility `status`, and member policy helpers write named lifecycle states. `starting` maps to `IN_GAME/DEALING`, with an alarm rollback path to `READY/CREATED`. Most room/game handlers still mutate and branch on compatibility `status`, so these models are only partially authoritative and route migration remains open.
- DO room state is authoritative and its snapshot/index plus a pending D1-projection marker are stored before the D1 upsert. Transient D1 failure leaves a durable, capped exponential retry deadline (5 seconds to 5 minutes) handled by the room alarm and the next room request. Failure injection covers D1 outage, DO storage failure before D1, and an alarm write failing after the state commit; alarm scheduling retries and each room request reconciles the alarm against the persisted deadline. Cross-service atomicity, live Cloudflare alarm delivery and prolonged outage recovery remain open.
- Room membership and match participants are now separate state in each room: active leave removes membership and marks forfeiture without splicing match seats. Timeout actions continue through the normal game validators; real-client acceptance remains open.
- Server WebSocket reconnect grace is implemented at 60 seconds with unit/DO policy coverage; authenticated browser/network-fault acceptance remains open. Match-scoped action idempotency is implemented; broader multi-tab policy remains incomplete.
- Account login uses configured Cloudflare rate-limit bindings, with local threshold and fail-closed tests; production/distributed behavior remains unverified. Response security headers/CSP and same-origin mutation guard exist; browser CSP review and penetration testing remain open.
- Room directory queries D1 while membership/status changes in a Durable Object. Local projection retry/failure-injection tests cover stale-index recovery; live D1/DO outage, Cloudflare alarm delivery and long-duration reconciliation remain unverified.
- Client rule helpers duplicate part of server validation; use server responses as authority and add parity tests before broad rule changes.
- CI is non-deploying and tests/typecheck/audit/syntax; local Chromium E2E evidence exists for selected two-to-five client flows. A maintained CI browser suite, isolated staging configuration, physical device checks and measured load test remain open.

## Target direction

Keep D1 for durable account/profile/social/history data, Durable Objects for live room and match state, and WebSockets for snapshots/events. Introduce separately versioned room, match and member states; define game-specific forfeit/reconnect behavior before changing active player lists; add idempotent action IDs and structured, redacted observability. Keep private hands out of room-wide broadcasts.
