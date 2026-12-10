# Feature inventory

Statuses: `IMPLEMENTED_AND_TESTED` means a source-level feature has a relevant automated test; `IMPLEMENTED_NOT_TESTED` means code exists but an integration/E2E proof is absent; `UI_ONLY` means no backed behavior was found; `MOCK_DATA` means seeded/sample content; `BROKEN` means a reproducible defect; `MISSING` means not implemented; `BLOCKED` means verification needs unavailable credentials/devices or production evidence.

| Area / user action | API or storage | UI | Test status |
|---|---|---|---|
| Register, login, logout, session lookup | Worker + D1 users/sessions + Cloudflare rate limits (30/IP/min, 8 per IP/name pair/min) | Auth screen | PARTIALLY TESTED: Worker route tests cover validation, salted PBKDF2 storage, wrong/correct password, case-insensitive login, secure cookie, request on a second device, logout invalidation and CSRF rejection using a D1 fake; live D1/rate-limit and browser flows remain NOT TESTED |
| Create room, public room list, join by code, reconnect to room | Worker + GameRoom + D1 room index | Lobby / waiting room | PARTIALLY TESTED: transient restore errors preserve the room code and retry; socket reconnect retries with capped backoff; stale-tab close and final-socket disconnect have DO tests; authenticated multi-device/browser recovery remains NOT TESTED |
| Room creation abuse throttle | Cloudflare Rate Limiting binding, 5/account/min | No new UI | IMPLEMENTED_NOT_TESTED (actual limit response not simulated locally) |
| Baseline CSP/security response headers | Worker middleware + Cloudflare `_headers` for static assets | No UI | IMPLEMENTED_AND_TESTED: response/config tests and live production headers verified; browser violation review and penetration testing remain open |
| Ready/unready, ready-gated start | GameRoom state + WebSocket | Added in this phase | IMPLEMENTED_AND_TESTED (policy unit tests; E2E still open) |
| Leave while waiting/finished, owner transfer, host controls, room expiry | GameRoom state + D1 metadata | Confirmed leave action | IMPLEMENTED_AND_TESTED (policy unit tests; API race/E2E open) |
| Leave/forfeit during active match | DO membership + retained match seat; timeout actions use normal game validation | Active forfeit confirmation and table control | IMPLEMENTED_AND_TESTED in handler tests; independent-browser acceptance remains open |
| Read private hand and room state | Member-checked Durable Object route | Game table | IMPLEMENTED_AND_TESTED at DO handler scope (outsider receives 403); authenticated multi-device acceptance remains open |
| Sâm rules, shuffle, score helpers | TypeScript game modules / Worker | Game table | IMPLEMENTED_AND_TESTED for covered rule cases; full rules conformance open |
| Tiến Lên rules and score helpers | TypeScript engine / Worker | Game table | IMPLEMENTED_AND_TESTED for covered cases; full rules conformance open |
| 10-second server turn timer, pass/lead progression | Durable Object alarm + pure turn helper | Countdown/table | IMPLEMENTED_AND_TESTED for timeout policy and 2–5 seat pass cycle |
| Offline practice and NPC | Browser-local state, no account currency | Practice screen | IMPLEMENTED_NOT_TESTED end-to-end; bot strategy is basic |
| Player search, friend requests, accept/decline, remove, block | Worker + social module + D1 | Community screen | IMPLEMENTED_AND_TESTED at route-module/Worker boundary for blocked-player search, per-user friend lists, resend after decline, duplicate requests, accept-vs-decline/block races, block/unblock/remove; authenticated browser E2E and live D1 integration remain open |
| Room invitations and invitation response | Social API + atomic D1 invite/notification batch + DO join; migrations `0008`/`0009` | Community screen | IMPLEMENTED_AND_TESTED at route-module scope (duplicate, batch failure, join retry); authenticated Worker/browser E2E and private-room authorization remain open |
| Profile edit, public profile, history, leaderboard | Profile module + D1 | Profile/ranking views | PARTIALLY TESTED: route tests cover private endpoint authorization, self-only display-name edits, history ownership, public achievements and leaderboard input whitelisting; completed-round idempotency and partial-retry accounting have tests; live D1/browser integration remains open |
| Missions, claim, style points, store, inventory/equip | Rewards module + D1 | Missions/collection views | PARTIALLY TESTED: claim and purchase use atomic D1 batches; tests cover duplicate claim, batch failure, duplicate purchase and insufficient points; inventory/equip authorization and live D1 concurrency remain open |
| Player reports and notification inbox/read actions | Social module + D1 | Community screen | IMPLEMENTED_AND_TESTED at route-module scope for self-report rejection, valid report insertion, per-user inbox and read ownership; production-authenticated integration remains open |
| Admin overview, user suspend, room close, reports/logs | Admin module + D1 roles/logs | Admin screen | PARTIALLY TESTED: anonymous/non-admin denial, self-suspend prevention, suspend session revocation, idempotent suspend/unsuspend and report status transitions/logs have route tests; room-close and full authenticated admin UI/D1 flow remain open |
| In-game chat / emoji / mute | No API or schema route found | No complete flow found | MISSING |
| Password reset/change, account recovery | No route found | No complete flow found | MISSING |
| Achievements distinct from missions, settings/help center | No complete server-backed flow found | Some navigation/product areas only | UI_ONLY or MISSING; audit each control before release |
| Browser/device compatibility, four-client E2E, load/stress | No automated harness found | — | BLOCKED / NOT TESTED |

This is a repository-level inventory, not a claim that every production button has been clicked. See the audit and release report for evidence boundaries.
