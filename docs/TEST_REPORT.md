# Test report

## Local evidence for this branch

- `npm test`: 16 tests passed. Existing engine tests plus regression coverage for rejection-sampled shuffle and pass reset/lead restoration.
- `npm run typecheck`: strict TypeScript check for Sâm, Tiến Lên, turns and shuffle modules passed.
- `node --check`: Worker and browser scripts checked for JavaScript syntax.
- `npx wrangler deploy --dry-run`: bundle/assets/bindings validation passed; it did not deploy.
- Migration `0007` and the matching room upsert SQL were exercised in an in-memory SQLite database, including waiting → playing timestamps/expiry behavior.

## Not tested in this branch

- Durable Object runtime integration, WebSocket handshake/reconnect/heartbeat, concurrent action races, four-client game, 20-game batch, privacy leak fuzzing, offline AI equivalence, mobile browser rendering, load, security penetration, production migration, backup/restore.
- No production data was changed and no production deploy was performed.

Prior release work had a two-player production smoke test, but that does not cover this branch's queue, lifecycle migration, reconnect protocol or 4-player acceptance.

## Local Worker integration evidence

Using a local Wrangler Worker, local D1 and local Durable Object (not production), three QA accounts exercised: account registration, 10-character room creation, D1 lobby discovery with an HTML-like room name, two WebSocket joins, concurrent start (one 200 and one 409), 13-card hands with no duplicate cards, observer hand redaction, opening-card play, pass returning lead and clearing the trick, and duplicate concurrent play (one 200 and one 409). QA account records were deleted from local D1. The Wrangler Durable Object local state directory remains under `.wrangler/state` because its recursive cleanup was blocked by the environment's automatic review; this is ignored local test state and contains the test room snapshot.
