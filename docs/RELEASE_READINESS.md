# Release readiness

Assessment date: 2026-12-11. This is an engineering readiness snapshot, not a certification or launch approval.

| Gate | Status | Evidence / open gap |
|---|---|---|
| Account registration/login/logout | PARTIAL | Local Chromium with separate contexts registers on one, logs into the same account on another, and confirms logging out the first does not revoke the second. Worker/D1 route fakes also cover hash/cookie/session behavior. Physical-device and production D1/rate-limit behavior, account recovery and live 429 remain unverified. |
| Game rule validation | PARTIAL | Server remains authoritative; online client legality affordances and offline practice now use the same bundled pure engines for both modes. Full regional rule conformance and interactive browser acceptance remain open. |
| Game action retry / replay | PARTIAL | Match-scoped action IDs and payload fingerprints persist in the authoritative DO snapshot for play/pass/S?m decisions. Local tests cover duplicates, conflicts, deadline retry and storage failure. Production Worker is deployed; authenticated real browser network-loss acceptance remains open. |
| Shuffle | PASS (unit scope) | Cryptographic rejection sampling and permutation test. |
| Turn and pass progression | PASS (unit/DO scope) | Timeout and pass cycle tested for 2-5 seats; player-ID turn identity, stable seat order and legacy-state migration are covered. Existing production-room migration is not yet acceptance-tested. |
| Ready/start gate | PASS (local DO integration scope) | Start rejected until all members are connected and ready; duplicate start is rejected. Local browser E2E also verifies waiting owner leave, former-owner private-state denial, remaining-member room continuity and subsequent start. |
| Waiting/post-game leave | PASS (local DO integration scope) | Member leave, host transfer, empty room closure, repeat leave and active forfeit with match-seat retention covered. |
| Lobby discovery/filtering | PARTIAL | Chromium verifies name/code/game filters and code entry; global push-based room-directory refresh is deployed with a capped polling fallback. Directory remains capped at 30; production multi-client acceptance remains open. |
| Private room state | PASS (local DO integration scope) | Non-member `/state` receives 403. WebSocket adversarial/fuzz coverage remains. |
| Multiplayer 2–5 clients | PARTIAL | Two independent Chromium contexts completed full local Tiến Lên opening-play flow; four independent contexts completed local Tiến Lên start and synchronized 3♠ opening play; five independent contexts completed local Sâm 5-seat start, mixed Báo Sâm/Không Sâm decisions, private hands and synchronized play. Physical devices, network faults and production-authenticated acceptance remain open. |
| Active forfeit / reconnect grace | PARTIAL | Final socket loss starts a 60-second server grace; unit/DO tests cover restoration and expiry policy. Two-context Chromium E2E reloads one client while offline, observes grace remotely, reconnects the same session and retains all 13 cards. Physical network outage, grace expiry with active clients and production acceptance remain open. |
| Social/rewards/admin APIs | PARTIAL | Route tests cover social ownership/races and admin anonymous/non-admin/self-suspend/idempotent status controls. Mission claim/store purchase and completed-round stats use guarded D1 batches with duplicate/retry tests. Authenticated browser flows, inventory/equip authorization, room-close E2E and live D1 failure/concurrency tests remain open. |
| D1 / Durable Object recovery | PARTIAL | DO authoritative state now carries a retryable D1 projection marker; local D1/DO failure-injection tests pass. Live Cloudflare alarm delivery, prolonged-outage reconciliation and backup/restore are not verified. |
| Rate limiting / CSRF / CSP | PARTIAL / OPEN | Bindings are configured; same-origin mutation checks are unit-tested. Live 429 behavior and CSP/security headers remain unverified. |
| Backup / restore | NOT TESTED | Existing guide only; no rehearsal evidence. |
| Load / cost | NOT TESTED | No p50/p95/p99, concurrency, or usage measurements. |
| Mobile / accessibility | PARTIAL | Chromium smoke at 375 x 812 verifies the lobby has no horizontal overflow and the join dialog fits/focuses/closes; other views, physical devices, keyboard-wide and screen-reader acceptance remain open. |
| CI / isolated staging | PARTIAL | Non-deploying CI passes on GitHub and dependency audit is clean. Separate staging bindings remain absent. |
| CI / dependency health | PARTIAL | Non-deploying GitHub Actions CI now passes run [48602341133](https://github.com/dinhhieu1st-debug/Game/actions/runs/48602341133) with tests, typecheck, syntax and audit. The locked Vitest tree was upgraded and audit reports zero vulnerabilities. Isolated staging remains absent. |
| Match stake / virtual currency | NOT IMPLEMENTED | Account `coins` exists, but no authoritative room stake/escrow/settlement API or age assurance is present. Master product policy permits entertainment-only non-monetary points and forbids deposits, withdrawals or cash conversion. |
| Age/legal readiness | NOT TESTED | No independent legal or age-assurance review. |

**Recommendation: PARTIAL, not ready for commercial/public launch.** The newly tested room policies reduce specific integrity risks but do not satisfy the master prompt's full multiplayer, security, operational, and release acceptance criteria. See [feature inventory](FEATURE_INVENTORY.md), [bug register](BUG_REGISTER.md), and [implementation roadmap](IMPLEMENTATION_ROADMAP.md).
