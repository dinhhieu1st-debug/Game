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
