# Room lifecycle test report

Date: 2026-12-10. Scope: pure room transition policies added to `src/game/roomLifecycle.ts` and the existing turn-cycle helper.

| Case | Automated result |
|---|---|
| Ready only for a room member while waiting | PASS (policy + DO integration) |
| Reject ready update after game begins | PASS (policy test) |
| Non-owner leaves without changing owner | PASS |
| Owner leaves and transfers to first connected member | PASS |
| Last member leaves and room closes | PASS |
| Duplicate leave is idempotent | PASS |
| Active-match leave is rejected without removing participant | PASS (policy + DO integration) |
| Start requires waiting, 2+ distinct members, connected and ready | PASS |
| All opponents pass for 2, 3, 4 and 5 seats; lead regains turn | PASS |
| Non-member room-state request receives 403 | PASS (DO integration) |
| Join same account twice does not duplicate a seat | PASS (DO integration) |
| Start is rejected until readiness and rejects duplicate start | PASS (DO integration) |
| Rate-limit wrapper handles missing, denied and failing bindings safely | PASS (unit) |

Commands: `npm test` (34 tests passed), `npm run typecheck`, `node --check worker.js`, `node --check app.js`, `git diff --check`, `npx wrangler deploy --dry-run`.

Not covered: real D1 writes, failed D1 writes, duplicate concurrent HTTP mutations, authenticated multi-device WebSocket, invitation access, browser visuals, or production data. These remain NOT TESTED.
