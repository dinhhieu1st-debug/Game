# Deployed versus repository

Audit baseline: 2026-12-10. Current working branch: `feature/full-product-completion`.

## Before this phase

- Cloudflare Worker `ame`, production URL `https://ame.dinhhieu1st.workers.dev/`.
- Latest observed production Version ID: `aa02a82b-cee4-4b92-91ff-fcbe1da3f9bc`.
- The feature branch baseline was Git commit `5b858f0`.
- Public `/` and `/api/health` returned HTTP 200; health JSON was `{"ok":true}`.
- Wrangler reports `Source: Unknown`; production headers do not expose a Git SHA. The mapping from Cloudflare version to source commit is therefore not independently provable from the deployment listing.

## Changes prepared in this phase

- Room member state includes READY/NOT_READY and start requires all members connected and ready.
- Waiting/post-game leave safely releases a seat, transfers owner deterministically, and is idempotent. Active leave is rejected without splicing a match participant.
- Room state reads require membership; stale sockets for departed members are closed during broadcast.
- Lobby UI includes readiness and safe leave feedback; completed rounds expose leave-room action.
- New room-policy and direct Durable Object integration tests cover the behaviors listed in `ROOM_LIFECYCLE_TEST_REPORT.md`.

This file records the pre-deploy evidence and intended diff. Append the actual Cloudflare Version ID and post-deploy HTTP checks after deployment. A successful GET alone does not validate authenticated room behavior.

## Deployment verification — 2026-12-10

- Deployed source commit: `3f7876c` (`feature/full-product-completion`).
- Cloudflare Version ID: `4aecd13a-c565-44ec-8bc2-90de72e2098a`.
- Health endpoint returned HTTP 200. A cache-busting request to `/index.html?verify=2` returned the updated lifecycle UI and cache-busted assets.
- The root `/` briefly returned older cached HTML; use hard refresh or `/index.html` if that persists.
- This smoke test does not substitute for authenticated multi-device room testing.

## Follow-up deploy — 2026-12-10

- Commit `9f22ce1` deployed as Cloudflare Version ID `261d3d60-d356-4827-a409-640b8783994d`.
- Production origin smoke: malicious Origin mutation returned 403; matching production Origin returned 200. Health and cache-busted lifecycle assets returned successfully.

## Room owner/expiry release — 2026-12-10

- Commit `fac5156`; Cloudflare Version ID `c47cea66-b495-4f79-a2ea-92a4635c195c`.
- Production health and cache-busted lobby/app assets verified. Live room data was not mutated.

## Owner controls deployment — 2026-12-10

- Commit `736f648`; Cloudflare Version ID `88af6c60-5adb-44c0-a045-ee38f6ec8a3f`.
- Health and cache-busted owner-control UI/JS verified. No production room data was mutated.

## Active forfeiture deployment — 2026-12-10

- Source commit `654d3a8`; cache refresh commit `e3ae0eb`.
- Cloudflare Version ID `2c4de69a-1730-4442-93b7-dd1ef482c6ea` is the current 100% deployment.
- Health and cache-busted UI/app assets verified. No production account or match data was changed.
- Browser-based multi-client gameplay remains unverified.
