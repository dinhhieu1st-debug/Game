# Production readiness

## State

**Not ready for production release.** This UI milestone is local to `feature/commercial-readiness`; it was not deployed or pushed.

## Evidence

- Production and repository public assets differ; see `DEPLOYED_VS_REPOSITORY.md`.
- Local game engine and room integration checks were completed in the prior engineering milestone; those do not validate the new visual shell.
- Unit/type/build checks for this change are pending final run.
- Browser screenshot review, mobile device test, four-client game acceptance, production encoding repair, staging separation, backup/restore rehearsal, security review and deployment provenance are open.
- No production D1 or Durable Object changes were made.

## Release gates

1. Fix and verify UTF-8 at HTTP response boundaries and establish which deployment artifact is live.
2. Run a staging deployment with an isolated database/DO namespace.
3. Run responsive visual and keyboard/screen-reader review.
4. Run multiplayer and reconnect acceptance with separate clients.
5. Confirm migration backup and rollback procedures.
6. Record Cloudflare deployment version and rollback target before release.
