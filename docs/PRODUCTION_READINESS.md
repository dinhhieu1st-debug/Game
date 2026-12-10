# Production readiness

## State

**PARTIAL — not ready for a broad commercial/public release.** This project has an active Cloudflare Worker, D1 and Durable Object backend. The current change improves room lifecycle integrity and has unit plus direct DO handler tests, but multi-device acceptance and operational readiness are not evidenced.

## Current evidence

- Deployed Worker Version ID: 237023d3-38ad-4424-aaec-2f199c5404c9; admin moderation idempotency and deployment smoke are recorded in DEPLOYMENT_VERSION_AUDIT.md.
- Production `/` and `/api/health` returned HTTP 200 before this phase. Cloudflare did not provide the source Git SHA.
- The active-forfeit phase required no schema change. A separate audit then found the invitation table missing from migration history; D1 migration `0008_room_invitations.sql` was applied to production on 2026-12-10, and Wrangler now reports no pending migrations. Authenticated invitation API behavior has not yet been exercised end to end.
- Local checks: 69 automated tests, strict typecheck, Worker/app syntax checks, diff check, Wrangler dry-run.
- Test scope and unverified flows are recorded in `TEST_REPORT.md` and `ROOM_LIFECYCLE_TEST_REPORT.md`.

## Open release gates

1. Authenticated 2–5 client browser gameplay, reconnect and multi-tab behavior.
2. Verify live rate-limit responses, complete CSP/security header review and add negative authorization tests.
3. Reconnect grace, invitation/private-room authorization and complete room/match/member state machines; active forfeit now has a local handler policy, but browser verification remains open.
4. Social, reward, history, admin and moderation API integration/permission tests.
5. Isolated staging, CI, D1 backup/restore rehearsal, DO recovery and cleanup monitoring.
6. Responsive/accessibility review, load measurements, privacy and legal review.

See `RELEASE_READINESS.md` and `IMPLEMENTATION_ROADMAP.md`. Do not characterize the game as commercially complete until these gates have evidence.

## Admin moderation idempotency — 2026-12-10

- Commit `56167ac` makes user suspend/unsuspend and report status changes conditional and batches each state transition with its audit log. Suspending also revokes sessions in that batch; repeated transitions conflict without creating extra log entries.
- Route tests cover anonymous/non-admin denial, self-suspension, session revocation, duplicate transitions and missing reports. SQLite executed equivalent batch statements and confirmed audit rows are written once.
- Cloudflare Version ID `237023d3-38ad-4424-aaec-2f199c5404c9` is serving the Worker. Production `/api/health` returned `{"ok":true}`. No production account, report or moderation data was modified.
- Total Vitest suite: 69 tests pass. Strict typecheck, admin syntax check, diff check and Wrangler dry-run pass. Full authenticated admin UI/D1 acceptance and room-close behavior remain unverified.
