# Feature completion matrix

| Area | API/backend | Persistent data | UI | Automated test | Acceptance state |
|---|---|---|---|---|---|
| Authentication/session | Present | D1 | Present | Worker integration tests with D1 fake: registration, password hashing, login, secure cookie, second request/device, logout invalidation, CSRF | PARTIAL; production D1, rate limits and browser acceptance remain open |
| Room create/join/list | Present | DO + D1 metadata | Present | No route integration test | PARTIAL |
| Ready/start gate | Present | DO state | Present in this phase | Pure policy tests | PARTIAL |
| Owner close / closed-room expiry | Present | D1 + DO expiry | Present in lobby | DO integration | PARTIAL |
| Manual host transfer / waiting-room kick | Present | DO state + event history | Present in lobby | Policy + DO integration | PARTIAL |
| Waiting/post-game leave | Present | DO + D1 metadata | Confirmation/error-safe client | Pure policy tests | PARTIAL |
| Active forfeit / member-match separation | DO membership plus retained player seat/cards | In-memory room and match state + D1 member index | Confirmation, leave action, forfeited-player marker | DO integration + policy tests | PARTIAL; multi-client E2E open |
| Host transfer on owner leave | Present | DO + D1 metadata | Derived from room owner | Pure policy test | PARTIAL |
| Member-only private state | Present | DO state | Existing game client | No authorization integration test | PARTIAL |
| Sâm and Tiến Lên moves | Present | DO state | Present | Rule unit tests | PARTIAL |
| Realtime and reconnect | Present with heartbeat/backoff | DO sockets/state | Present | No network fault test | PARTIAL |
| Social, notifications, invitations | Present | D1 | Present | No API suite | PARTIAL |
| Rewards, inventory, leaderboard, profile | Present | D1 | Present | Reward and profile route-module tests with D1 fakes; completed-round idempotency | PARTIAL; live D1 and authenticated browser acceptance remain open |
| Admin and moderation | Present for selected actions | D1 | Present | No permission suite | PARTIAL |
| Chat, account recovery, settings/help | Missing/incomplete | No complete service found | Incomplete | — | NOT IMPLEMENTED |
| Backup/restore, load, multi-device E2E | Operational evidence absent | D1/DO | — | No harness/evidence | NOT TESTED |

No category is marked production-accepted solely because its UI or route exists.
