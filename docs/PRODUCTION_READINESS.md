# Production readiness

## State

**Not ready for broad production release.** UI foundation deployed to the existing production Worker on 2026-12-10 after a production room-list failure was traced to missing D1 room lifecycle columns.

## Evidence

- Production and repository public assets differ; see `DEPLOYED_VS_REPOSITORY.md`.
- Local game engine and room integration checks were completed in the prior engineering milestone; those do not validate the new visual shell.
- Unit/type/build checks for this change are pending final run.
- Browser screenshot review, mobile device test, four-client game acceptance, production encoding repair, staging separation, backup/restore rehearsal, security review and deployment provenance are open.
- Worker version `83de78cc-3880-4d95-8bd0-8dc6aee0f011` serves the UI foundation.
- Worker version `89b9a045-7852-4097-892c-81bb2ce43b7e` includes the Vietnamese typography/source-string correction; served assets were read back and verified.
- Before the follow-up fix, D1 `rooms` lacked the four fields required by the deployed room-list query. `migrations/0007_room_lifecycle.sql` was applied after exporting a pre-migration SQL backup to the machine's Temp directory. The migration added `visibility`, `started_at`, `finished_at`, `expires_at`, backfilled lifecycle timestamps, and created the expiry index; it did not delete account or game-history rows.
- Verified that effects from migrations `0002` through `0006` were already present in production, then recorded `0002`–`0007` in D1's `d1_migrations` table. `wrangler d1 migrations list --remote` now reports no pending migrations.
- D1 schema is repaired, but the authenticated room-list flow still needs confirmation in the user's logged-in browser. The unauthenticated API correctly returns 401 and cannot validate room discovery.

## Release gates

1. Establish deployment provenance and verify every screen against the production artifact.
2. Run a staging deployment with an isolated database/DO namespace.
3. Run responsive visual and keyboard/screen-reader review.
4. Run multiplayer and reconnect acceptance with separate clients.
5. Confirm migration backup and rollback procedures.
6. Record Cloudflare deployment version and rollback target before release.
