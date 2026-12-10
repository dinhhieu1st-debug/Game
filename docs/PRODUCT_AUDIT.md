# Product audit

Audit baseline: 2026-12-10. Repository: `feature/full-product-completion`, based on deployed commit `5b858f0`.

## Evidence and limits

- Read the application entry point, browser scripts/styles, Worker, Durable Object, game engines, server modules, SQL schema, migrations, existing tests, Wrangler configuration and existing product documentation.
- Production baseline responded `200` at `/` and `/api/health` returned `{"ok":true}`. Wrangler reported production Version ID `aa02a82b-cee4-4b92-91ff-fcbe1da3f9bc` before the changes in this branch.
- Production deployment history does not include a source SHA. Cloudflare's version listing and public HTTP responses are evidence of a deployment, not proof that a particular Git commit produced it.
- No authenticated two-device browser session was available. The in-app browser runtime returned no available browser, so private API flows, interaction states, and visual behavior are not claimed as end-to-end tested.
- No write request was sent to production during the baseline audit. D1 data and user accounts were not inspected or changed.

## Findings

The repository contains a real Cloudflare Worker, a Durable Object for each room, D1-backed account/profile/social/reward/admin modules, static card assets, Sâm and Tiến Lên rule modules, and a small Vitest suite. This is a functioning product foundation, not a complete commercial platform.

Critical room findings fixed in this phase:

1. Lobby members had no READY/NOT_READY state; start only checked connection.
2. Leave removed a player unconditionally, including during an active match, and host succession was not explicitly audited.
3. Repeated leave did not have an explicit idempotent response.
4. Any authenticated account possessing a room code could request `/state`; access is now member-checked.
5. Departed WebSockets could remain attached and receive room events; broadcast now closes sockets whose identity is no longer a member.

Material gaps still open: browser/network-fault acceptance for the implemented 60-second reconnect grace, room invitation/visibility enforcement, rate-limit live behavior tests, full API integration tests, multi-browser E2E, monitoring dashboards, backup/restore rehearsal, chat, settings/help screens, password reset, achievements, and comprehensive moderation workflows. The production D1 invitation table was missing from migration history; migration `0008_room_invitations.sql` has now been applied and verified. Authenticated invite/accept/reject behavior still needs end-to-end verification.

## Release assessment

**PARTIAL — not release-ready.** Unit and static checks cover game rules, turn passing, and the room lifecycle policies added here. Production multi-account E2E, browser compatibility, load, and recovery evidence are still missing. See [release readiness](RELEASE_READINESS.md), [feature inventory](FEATURE_INVENTORY.md), and [bug register](BUG_REGISTER.md).
