# Backup and restore status

Cloudflare D1 Time Travel is enabled automatically for the production database. On 2026-12-14, `npx wrangler d1 time-travel info game-db --json` returned a current bookmark, confirming that point-in-time recovery is available. The database's plan/retention tier was not established in this audit.

No export retention policy, restore script, or restore rehearsal against a separate database was found. A production restore was not attempted because Time Travel restore overwrites the database in place. Durable Object storage export/recovery is not documented or tested, so D1 PITR alone does not recover active private hands or room state.

Before public launch, establish the account's D1 Time Travel retention tier, an external export/retention policy, access controls, restore-point objective and recovery-time objective. Rehearse export into a separate database and validate users, profiles, room metadata, history, inventory and foreign-key relationships. Active Durable Object rooms need a separate recovery policy because a D1 export does not contain their private hands/state. Keep export files outside the repository and restrict/encrypt them because they contain personal data.

**Status: PARTIAL / NOT READY.** D1 point-in-time recovery availability is verified; export retention, separate-database restore rehearsal, and Durable Object recovery remain unverified. Do not describe full backup/restore as tested until an actual rehearsal is recorded here.
