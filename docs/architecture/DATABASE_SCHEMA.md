# Database schema

The source of truth for fresh installations is `database/schema.sql`; incremental changes are under `database/migrations/`. D1 is configured as `game-db` in `wrangler.jsonc`. The current configuration refers to one database, not a staging/prod pair.

| Table | Purpose | Key integrity |
|---|---|---|
| `users`, `sessions` | Account and hashed session token | Unique case-insensitive username; sessions cascade with account |
| `rooms` | Lobby projection and lifecycle metadata | `room_id` primary key; game type, seats, IDs, state, visibility, timestamps, expiry |
| `player_profiles` | Display name, progression, cosmetics | One row per user |
| `game_history` | Completed round results | Unique `(round_id,user_id)` prevents duplicate history |
| `user_achievements` | Earned achievements | Composite primary key prevents duplicate award |
| `friends`, `friend_requests`, `blocked_users` | Social graph and controls | Composite uniqueness and self-reference checks |
| `notifications`, `player_reports` | User notices and moderation submissions | User foreign keys; report status check |
| `mission_claims` | Claim deduplication | Unique `(user_id,mission_key,period_key)` |
| `store_items`, `user_inventory` | Cosmetic catalogue and ownership | Unique item ownership; foreign keys |
| `admin_roles`, `admin_logs` | Server authorization and audit trail | Role tied to user; admin actions reference admin |

`rooms.player_count` is the current player count; the master specification calls this `current_players`. Migration `0007_room_lifecycle.sql` adds visibility and start/finish/expiry timestamps and an expiry index. That migration is local branch work and has not been applied to the configured remote D1.

## Retention and gaps

No automated backup, restore, account deletion workflow, room purge job or event-log retention job exists yet. Room metadata is hidden from the public list when expired; physical cleanup still needs a scheduled policy. Foreign-key cascade behavior should be verified in the deployed D1 configuration.
