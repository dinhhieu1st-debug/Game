import { build } from 'esbuild'
import { copyFileSync, mkdirSync } from 'node:fs'
mkdirSync('public/chess', { recursive: true })
await build({
  entryPoints: ['src/chess/client.js'],
  outfile: 'public/chess/client.js',
  format: 'esm',
  bundle: true,
  minify: true,
  target: 'es2022',
  legalComments: 'eof',
})
for (const ext of ['js', 'wasm']) {
  const file = 'stockfish-17.1-lite-single-03e3232.' + ext
  copyFileSync('node_modules/stockfish/src/' + file, 'public/chess/' + file)
}
for (const [name, license] of [
  ['three', 'LICENSE'],
  ['chess.js', 'LICENSE'],
  ['stockfish', 'Copying.txt'],
]) {
  copyFileSync('node_modules/' + name + '/' + license, 'public/chess/' + name + '-LICENSE.txt')
}
