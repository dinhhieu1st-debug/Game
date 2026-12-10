# Target architecture

The target retains the current Cloudflare stack. Browser clients send authenticated intent to the Worker; each room Durable Object is the serialized authority for membership, turns, cards and scoring. D1 owns account/profile/history and room-directory records. Worker Assets serves static resources.

```text
Browser ──HTTPS/API── Worker auth/router ──D1
   │                       │
   └────WebSocket──────────┴── Room Durable Object ── durable storage
```

## Boundaries

- Game modules contain deterministic rule operations and no DOM/Cloudflare dependencies.
- Worker validates identity, maps room IDs to Durable Objects and applies account-scoped APIs.
- A room object serializes fetch, WebSocket and alarm work; D1 directory update is attempted before DO snapshot commit.
- A player view is generated for one authenticated room member and contains their hand only.
- Room metadata is a D1 projection; DO storage is authoritative for active game state.

## Migration from current code

The DO request queue and state version, room lifecycle migration and retry-aware WebSocket client are in progress in this branch. Offline practice remains a separate browser implementation and must be unified with shared engine logic before release. Event sourcing, action IDs, staging isolation and backup/restore are not implemented.

## Operational invariants

1. A rejected action does not change durable game state.
2. One room processes state-changing requests sequentially.
3. The D1 room directory is not the source of cards or turns.
4. An active player receives no opponent hand.
5. Rewards derive from an idempotently recorded completed round.
6. Practice points have no cash value or redemption path.

These are design targets; only the items listed as verified in `TEST_REPORT.md` have direct evidence.
