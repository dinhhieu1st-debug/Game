# Repository audit

Audit date: 2026-12-10 (Asia/Bangkok). Branch: `feature/commercial-readiness`. Scope: tracked and untracked source in the local checkout; read-only inspection of current files and Git history. No production writes, migrations, deploys, or pushes were performed for this audit.

## Repository and history

- Remote: `https://github.com/dinhhieu1st-debug/Game.git`; branch before this task: `main`; latest committed revision observed: `5369cce`.
- The checkout already contained uncommitted application changes before audit. They were preserved while creating this branch; they are not attributable to this audit.
- Runtime is plain HTML/CSS/JavaScript, Cloudflare Worker, D1, Durable Objects (`GameRoom`), WebSocket, and Worker Assets. There is no bundler or lint script. Vitest and TypeScript are installed; existing tests are in `src/game/SamLocEngine.test.ts`.
- D1 schema and migrations are in `schema.sql` and `migrations/0002` through `0006`. Wrangler binds production-named database `game-db`; there is no separate staging configuration in this checkout.

## Data flow found

1. Browser login/register posts to `/api/login` or `/api/register`; Worker hashes password with PBKDF2 and creates a random server-side session whose hash is stored in D1. Cookie is `HttpOnly`, `Secure`, `SameSite=Lax`.
2. Room API authenticates the cookie, forwards account ID and display name to a room Durable Object.
3. `GameRoom` persists state to Durable Object storage and attempts to upsert room metadata in D1. D1 errors are caught and logged, so a room state write can succeed without a discoverable D1 room record.
4. Server validates plays with Sâm or Tiến Lên engine functions, updates hands/turn/table, persists and broadcasts private `playerView` state through WebSocket. Finished games are recorded in D1 with uniqueness on `(round_id,user_id)`.
5. Browser renders room/game state and exposes profile, history, leaderboard, social, missions, inventory and admin APIs.
6. Offline practice owns its game state in browser JavaScript, uses a separate local rules/AI implementation, and shuffles in the browser. It is practice only and does not write account rewards.

## Confirmed findings

- P1: room D1 upsert failures are swallowed; D1 room discovery can silently omit a live DO room.
- P1: the browser sends a WebSocket `refresh` every 2.5 seconds and falls back to HTTP state polling; WebSocket close reconnects after a fixed delay without bounded backoff/jitter.
- P1: game start accepts both `waiting` and `finished`. It rejects a duplicate once status advances, but the state machine has no explicit next-round transition.
- P1: seat display uses `players[i+1]`; it does not calculate relative to the current player and can place the wrong players.
- P1: online rules are server-authoritative; offline practice reimplements classification, pass, scoring, and AI locally instead of sharing the engine.
- P1: server shuffle uses `crypto.getRandomValues()` with modulo reduction, which introduces modulo bias.
- P1: room and player data are interpolated into `innerHTML` in `app.js`; user-controlled names therefore reach an HTML parser without escaping.
- P1: registration policy is 8–128 characters on server but `index.html` sets a 6-character minimum and has no maximum.
- P2: room lifecycle metadata omits visibility, start/finish/expiry timestamps; there is no cleanup/expiry policy visible in code.
- P2: room/client protocol has no state version or action idempotency key; state pushes are unversioned.
- P2: no turn timer beyond Sâm decision-window alarm; no persisted reconnect grace period.
- P2: account login brute-force limiting, email verification/password reset and recovery flow are absent.
- P2: no security headers/CSP/rate-limit binding found in `wrangler.jsonc` or Worker response path.
- P2: no staging environment, CI workflow, backup/restore procedure, load benchmark or browser end-to-end suite found.
- P2: admin operations for role management, game/rules configuration and event management are absent.

## Verified existing strengths

- Room/game logic executes in a per-room Durable Object; state is written to DO storage.
- Private HTTP/WebSocket state is generated via `playerView`, which returns only the requesting user's hand; opponent hands are not present in active-room view.
- Account role checks for admin endpoints are server-side and backed by `admin_roles`.
- D1 match history uses an idempotent unique constraint; reward claim uses a unique `(user_id,mission_key,period_key)` key.
- Authentication cookie flags and token hashing are present.
- Practice points have no cash-out/deposit/withdrawal endpoint. The project documentation explicitly excludes wagering and money conversion.
- Before this audit, the game engine suite had 14 passing tests and TypeScript typecheck passed; these are a baseline, not evidence of full multiplayer or commercial readiness.

## Limitations

This is a source audit, not a full Cloudflare/browser audit. The local environment can access the configured production service, but this task does not authorize production changes. Four-client acceptance, reconnect fault injection, backup/restore, security penetration, load tests, legal review and mobile visual QA remain unverified.

## Work completed after baseline inspection

On `feature/commercial-readiness`, the room DO now serializes HTTP/WebSocket/alarm work, stores monotonic state versions, handles a locked start transition with recovery alarm, supports explicit next-round transition, and writes D1 metadata before committing the DO snapshot. A lifecycle migration adds visibility/start/finish/expiry fields; new room codes use 50 bits from Web Crypto. The client uses heartbeat and bounded exponential reconnect, removes the 2.5-second room-state polling, renders room/player names with text nodes, and computes opponent seats relative to the current seat. Auth form password lengths now match server bounds. Sâm Bắc is now the default game in the selector as requested by this specification.

Local evidence: 16 Vitest tests, strict typecheck, Worker syntax check, Wrangler dry-run, and in-memory SQLite migration/upsert test passed. These changes are not deployed; migration `0007` has not been applied to remote D1.
