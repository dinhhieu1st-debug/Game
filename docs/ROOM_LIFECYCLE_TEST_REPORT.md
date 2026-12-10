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
| Active-match leave forfeits membership but preserves participant seat/hand/turn; timeout action remains legal | PASS (policy + DO integration) |
| Start requires waiting, 2+ distinct members, connected and ready | PASS |
| All opponents pass for 2, 3, 4 and 5 seats; lead regains turn | PASS |
| Non-member room-state request receives 403 | PASS (DO integration) |
| Join same account twice does not duplicate a seat | PASS (DO integration) |
| Start is rejected until readiness and rejects duplicate start | PASS (DO integration) |
| Rate-limit wrapper handles missing, denied and failing bindings safely | PASS (unit) |
| Owner-only close, closed-room join denial and 24-hour state expiry | PASS (DO integration) |
| Manual owner transfer, waiting-room kick and kicked-member reconnect denial | PASS (policy + DO integration) |
| Kicked member receives removal event and socket closure | PASS (DO integration) |
| Owner forfeits in active match and transfers management without changing turn/roster | PASS (DO integration) |
| Abandoned waiting room expires, closes and later deletes its snapshot | PASS (DO integration) |
| An expired room rejects a late join before state mutation | PASS (DO integration) |
| Start checks connected/ready state in both member and seat rosters | PASS (policy + DO integration) |
| Cross-origin mutation and missing-origin rejection | PASS (unit) |
| Wrong-turn and non-owned-card plays do not mutate state | PASS (DO integration) |
| Legal play updates shared turn/table state | PASS (DO integration) |
| Simultaneous start attempts serialize to one success and one conflict | PASS (DO integration) |

Commands: `npm test` (45 tests passed), `npm run typecheck`, `node --check worker.js`, `node --check app.js`, `git diff --check`, `npx wrangler deploy --dry-run`.

Additional API-level checks now cover rejected cross-origin mutations, missing origin metadata, wrong-turn play, non-owned cards, legal turn advancement and concurrent start. Not covered: real D1 writes, failed D1 writes, duplicate concurrent HTTP mutations, authenticated multi-device WebSocket, invitation access, browser visuals, or production data. These remain NOT TESTED.
