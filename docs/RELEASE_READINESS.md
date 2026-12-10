# Release readiness

This report reflects local evidence on branch `feature/commercial-readiness`. No production deployment or push was performed.

| Gate | Status | Evidence / gap |
|---|---|---|
| Account registration/login/logout | PARTIAL | Cookie sessions and password validation exist; no rate limits, recovery or age enforcement tests |
| Server-side game validation | PARTIAL | Both engines validate online plays; full variant approval/versioning and game transition tests incomplete |
| Shuffle | PASS (unit scope) | Crypto rejection-sampled shuffle and permutation test |
| Pass reset | PASS (unit scope) | Regression test returns lead and clears active trick |
| Room start lifecycle | PARTIAL | Waiting-only start, recovery alarm and concurrent-start integration (one 200, one 409) on local DO; four-player acceptance remains |
| Multiplayer 4 clients / 20 games | NOT TESTED | No automated acceptance harness |
| Private hand isolation | PARTIAL | Local non-member HTTP response had an empty hand; adversarial WebSocket fuzz test remains |
| Duplicate request/idempotency | PARTIAL | Local duplicate concurrent play yielded one 200 and one 409; explicit action ID/replay cache absent |
| Reconnect | PARTIAL | Exponential backoff, jitter, heartbeat and stateVersion added; browser/network fault injection remains |
| D1 migration | PARTIAL | Migration and upsert SQL passed in-memory SQLite; not applied to staging/remote D1 |
| XSS | PARTIAL | Main lobby dynamic text now uses `textContent`; no complete automated XSS scan |
| Admin authorization | PARTIAL | Server-side role checks exist; capabilities/approval reasons incomplete |
| Backup / restore | NOT TESTED | No backup or restore rehearsal |
| Security audit | PARTIAL | Static review only; rate limits, CSRF/CSP and penetration tests open |
| Load / cost | NOT TESTED | No benchmarks |
| Mobile / accessibility | NOT TESTED | No device/browser visual QA |
| Legal conditions | NOT TESTED | Counsel/classification/age assurance not established |
| CI/CD / staging separation | FAIL | No CI workflow or isolated staging environment |

**Release recommendation: DO NOT RELEASE as a commercial/public service.** This branch is an incremental engineering milestone, not commercial completion.
