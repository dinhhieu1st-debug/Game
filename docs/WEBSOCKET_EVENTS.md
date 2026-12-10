# WebSocket protocol (current)

The current protocol is intentionally small and is not yet the event catalogue in the master specification.

- Connect: authenticated `GET /api/rooms/:code/socket` with WebSocket upgrade. The room Durable Object checks that the account belongs to the room.
- Initial/update message: JSON `{type:"state", room, hand, yourTurn, samDecision, openingCard}` generated separately for each connection.
- Heartbeat: client sends text `ping`; server replies `pong`.
- Legacy `refresh` text requests the current private state.
- Server broadcasts a fresh per-player `state` after room mutation.
- Client reconnects with capped exponential delay and jitter, at most eight attempts, and closes after a missed heartbeat response. Explicit leave cancels timers.
- `room.stateVersion` increases on each durable save; the browser ignores older versions.

No typed event IDs, server sequence, action IDs, ACK/replay, schema negotiation, heartbeat metrics or browser-level fault-injection test exists. Socket messages are not persisted as a replayable event log. See `TEST_REPORT.md` before relying on this protocol in production.

## Turn clock

Each online `playing` room snapshot includes a server-authoritative `turnDeadline` (Unix milliseconds) and `serverNow` for client clock-offset compensation. Each turn lasts 10 seconds. A Durable Object alarm automatically passes when a trick is active; when leading a trick, it plays the player's lowest card (or the required opening card in Tiến Lên, with Sâm's one-card report rule preserved). Successful plays and passes arm the next turn's deadline. The browser countdown is presentation only; the Durable Object enforces the deadline. Offline practice uses a local timer and the same auto-pass/auto-lead behavior; no account data is involved.
