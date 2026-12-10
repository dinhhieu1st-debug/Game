# Deployment guide (current state)

`wrangler.jsonc` targets the existing `ame` Worker and a single production D1 database. There is no isolated staging environment. `npx wrangler deploy --dry-run` is safe for packaging validation; a real deploy updates the public Worker and must only be done under the user's explicit instruction for the particular change. The deployment version audit records the currently observed Cloudflare Version ID separately from the Git SHA.

1. Provision a distinct staging D1 database and bindings; keep production database IDs and secrets separate.
2. Apply migrations to staging and verify schema/backfill.
3. Run unit, integration, DO, WebSocket and browser checks against staging.
4. Deploy a staging Worker and verify health/assets/account/room flows.
5. Back up production D1 and validate restoration before approving a production migration.
6. Apply reviewed migrations, deploy one compatible Worker version, run smoke checks, and document rollback. Do not roll back schema destructively.

Current local validation: `npm test`, `npm run typecheck`, JavaScript syntax checks, `git diff --check`, and `npx wrangler deploy --dry-run`. Configure Cloudflare secrets with Wrangler secret bindings rather than source files if new secrets are introduced. Do not use production accounts for destructive acceptance testing; use a separately provisioned staging account and isolated D1/DO first.
