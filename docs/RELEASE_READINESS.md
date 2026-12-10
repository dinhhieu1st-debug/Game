# Release readiness

Assessment date: 2026-12-10. This is an engineering readiness snapshot, not a certification or launch approval.

| Gate | Status | Evidence / open gap |
|---|---|---|
| Account registration/login/logout | PARTIAL | Local Chromium with separate contexts registers on one, logs into the same account on another, and confirms logging out the first does not revoke the second. Worker/D1 route fakes also cover hash/cookie/session behavior. Physical-device and production D1/rate-limit behavior, account recovery and live 429 remain unverified. |
| Server-side game validation | PARTIAL | Both game engines validate plays; complete rule conformance and multi-client match tests remain. |
| Shuffle | PASS (unit scope) | Cryptographic rejection sampling and permutation test. |
| Turn and pass progression | PASS (unit scope) | Timeout policy and pass cycle tested for 2–5 seats. |
| Ready/start gate | PASS (local DO integration scope) | Start rejected until all members are connected and ready; duplicate start is rejected. Local browser E2E also verifies waiting owner leave, former-owner private-state denial, remaining-member room continuity and subsequent start. |
| Waiting/post-game leave | PASS (local DO integration scope) | Member leave, host transfer, empty room closure, repeat leave and active forfeit with match-seat retention covered. |
| Lobby discovery/filtering | PARTIAL | Chromium verifies name/code/game filters, explicit refresh and code entry; directory is capped at 30 and refreshes on an 8-second poll, without global push. |
| Private room state | PASS (local DO integration scope) | Non-member `/state` receives 403. WebSocket adversarial/fuzz coverage remains. |
| Multiplayer 2–5 clients | PARTIAL | Two independent Chromium contexts completed full local Tiến Lên opening-play flow; four independent contexts completed local Tiến Lên start and synchronized 3♠ opening play; five independent contexts completed local Sâm 5-seat start, mixed Báo Sâm/Không Sâm decisions, private hands and synchronized play. Physical devices, network faults and production-authenticated acceptance remain open. |
| Active forfeit / reconnect grace | PARTIAL | Final socket loss starts a 60-second server grace; unit/DO tests cover restoration and expiry policy. Two-context Chromium E2E reloads one client while offline, observes grace remotely, reconnects the same session and retains all 13 cards. Physical network outage, grace expiry with active clients and production acceptance remain open. |
| Social/rewards/admin APIs | PARTIAL | Route tests cover social ownership/races and admin anonymous/non-admin/self-suspend/idempotent status controls. Mission claim/store purchase and completed-round stats use guarded D1 batches with duplicate/retry tests. Authenticated browser flows, inventory/equip authorization, room-close E2E and live D1 failure/concurrency tests remain open. |
| D1 / Durable Object recovery | PARTIAL | DO authoritative state now carries a retryable D1 projection marker; local D1/DO failure-injection tests pass. Live Cloudflare alarm delivery, prolonged-outage reconciliation and backup/restore are not verified. |
| Rate limiting / CSRF / CSP | PARTIAL / OPEN | Bindings are configured; same-origin mutation checks are unit-tested. Live 429 behavior and CSP/security headers remain unverified. |
| Backup / restore | NOT TESTED | Existing guide only; no rehearsal evidence. |
| Load / cost | NOT TESTED | No p50/p95/p99, concurrency, or usage measurements. |
| Mobile / accessibility | PARTIAL | Chromium smoke at 375 x 812 verifies the lobby has no horizontal overflow and the join dialog fits/focuses/closes; other views, physical devices, keyboard-wide and screen-reader acceptance remain open. |
| CI / isolated staging | FAIL | No CI workflow or separate staging bindings found. |
| Age/legal readiness | NOT TESTED | No independent legal or age-assurance review. |

**Recommendation: PARTIAL, not ready for commercial/public launch.** The newly tested room policies reduce specific integrity risks but do not satisfy the master prompt's full multiplayer, security, operational, and release acceptance criteria. See [feature inventory](FEATURE_INVENTORY.md), [bug register](BUG_REGISTER.md), and [implementation roadmap](IMPLEMENTATION_ROADMAP.md).
