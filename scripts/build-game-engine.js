import { build } from 'esbuild';

await build({
  entryPoints: ['src/game/browser.ts'],
  outfile: 'public/assets/game-engine.js',
  bundle: true,
  format: 'iife',
  globalName: 'HoiQuanGameEngineBundle',
  target: ['es2022'],
  minify: true,
  legalComments: 'none'
});
