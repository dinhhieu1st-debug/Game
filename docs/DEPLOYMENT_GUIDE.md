# Deployment guide (current state)

`wrangler.jsonc` currently targets the existing `ame` Worker and a single D1 database. There is no isolated staging environment. The instructions below describe the safe sequence required once staging exists; do not apply this branch's migration to production as part of routine local checks.

1. Provision a distinct staging D1 database and bindings; keep production database IDs and secrets separate.
2. Apply migrations to staging and verify schema/backfill.
3. Run unit, integration, DO, WebSocket and browser checks against staging.
4. Deploy a staging Worker and verify health/assets/account/room flows.
5. Back up production D1 and validate restoration before approving a production migration.
6. Apply reviewed migrations, deploy one compatible Worker version, run smoke checks, and document rollback. Do not roll back schema destructively.

Current local validation command: `npx wrangler deploy --dry-run`. Current branch has not been deployed or pushed. Configure Cloudflare secrets with Wrangler secret bindings rather than source files if new secrets are introduced.
