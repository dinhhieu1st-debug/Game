import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

for (const root of ['public/js', 'src', 'scripts', 'tests']) {
  for (const file of readdirSync(root, { recursive: true })) {
    if (/\.m?js$/.test(file)) execFileSync(process.execPath, ['--check', join(root, file)]);
  }
}

const html = readFileSync('public/index.html', 'utf8');
const paths = new Set(['/chess/client.js','/chess/stockfish-17.1-lite-single-03e3232.js','/chess/stockfish-17.1-lite-single-03e3232.wasm','/chess/stockfish-source.tar.gz','/chess/stockfish-LICENSE.txt']);
for (const [, path] of html.matchAll(/(?:href|src)="(\/[^"?#]+)/g)) {
  paths.add(path);
}
for (const suit of 'cdhs') {
  for (const rank of [...'A23456789', '10', ...'JQK']) {
    paths.add('/assets/cards/' + suit + rank + '.svg');
  }
}
for (const path of paths) {
  if (!existsSync(join('public', path))) throw Error('Missing public asset ' + path);
}
console.log('Verified ' + paths.size + ' public assets.');
