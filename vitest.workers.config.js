import { readFile } from 'node:fs/promises';
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');

export default defineConfig({
  plugins: [cloudflareTest({
    wrangler: { configPath: './wrangler.jsonc' },
    remoteBindings: false,
    miniflare: { bindings: { TEST_SCHEMA_SQL: schema } },
  })],
  test: {
    include: ['src/server/worker.runtime.workers.js'],
    setupFiles: ['src/server/worker.runtime.setup.js'],
    testTimeout: 30_000,
  },
});
