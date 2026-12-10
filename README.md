# Hội Quán Bốn Mùa

A Cloudflare Workers card-game platform. The current game modules are Tiến Lên Miền Nam and Sâm Bắc. Room state and private hands are stored in Durable Objects; accounts, room discovery, and social records are stored in D1. The client never chooses a winner or changes practice points.

## Local checks

```sh
npm install
npm test
npm run typecheck
npx wrangler deploy --dry-run
```

## Cloudflare deploy

1. Configure the `game-db` D1 database and the `ROOMS` Durable Object binding in `wrangler.jsonc`.
2. Apply `schema.sql` to a fresh database. For the existing database, migrations in `migrations/` are incremental and must be applied once.
3. Run `npx wrangler deploy` from the project root.

## Rules and safety

See [docs/GAME_RULES.md](docs/GAME_RULES.md). The platform is for entertainment and practice points only. It does not support wagering, cash deposits or withdrawals, or cash-out rewards.
