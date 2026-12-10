# Current architecture

## Components

```text
Browser (HTML/CSS/JS)
  ├─ Worker Assets: page, card SVGs, styles and scripts
  ├─ Worker API: auth, profile, social, rewards, admin, room routing
  └─ WebSocket ─ Worker ─ Durable Object instance per room
                             ├─ durable room state and hands
                             └─ WebSocket clients and Sâm decision alarm

D1: users/sessions, room directory, profile/history, social, missions,
inventory, reports, admin roles and audit records
```

## Request paths

- Authentication: `/api/register`, `/api/login`, `/api/logout`, `/api/me`.
- Room directory/create: `/api/rooms`; room actions are routed through `/api/rooms/:code/:action`.
- `GameRoom` stores `state` in DO storage and upserts a metadata row in D1 on saves.
- Game rules: `src/game/SamLocEngine.ts` and `src/game/TienLenEngine.ts`; Worker delegates online validation/scoring to them.
- Profiles and game history: `src/server/profiles.js`.
- Friends, blocks, reports, notifications: `src/server/social.js`.
- Missions, store and inventory: `src/server/rewards.js`.
- Admin: `src/server/admin.js`.
- Offline practice is implemented separately in `offline.js` and is browser-owned.

## Persistence and recovery

DO storage retains current room state across object eviction/restart. D1 stores room listing metadata and completed match history. The current code does not implement a replayable event log, snapshot migration/versioning, scheduled room expiry, or backup/restore automation. The D1 room write is best-effort because `GameRoom.save()` catches its errors; this can make directory state disagree with DO state.

## Current realtime behavior

WebSocket messages broadcast private player views after room mutations. The browser additionally requests state every 2.5 seconds and sends `refresh` over the socket. Reconnect uses a fixed 1.8-second delay; no exponential backoff, jitter, max-attempt policy, heartbeat/pong deadline, or state version exists.

## Environment

`wrangler.jsonc` has one Worker, one D1 binding named `game-db`, one Durable Object binding named `ROOMS`, and one assets directory. It points to a single database ID and contains no staging environment or separately named staging resources.
