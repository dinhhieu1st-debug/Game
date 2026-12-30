import { lstatSync, realpathSync, rmSync } from 'node:fs'
import { resolve, relative, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)))
// Only remove reproducible test output. Preserve local databases, archives and artwork.
for (const name of ['artifacts/qa', 'coverage', 'test-results', 'playwright-report', 'blob-report']) {
  const target = resolve(root, name)
  const info = lstatSync(target, { throwIfNoEntry: false })
  if (!info) continue
  const actual = realpathSync(target)
  const rel = relative(root, actual)
  if (!info.isDirectory() || info.isSymbolicLink() || actual !== target ||
      !rel || rel.startsWith('..') || isAbsolute(rel)) {
    throw new Error('Unexpected output path ' + name)
  }
  rmSync(target, { recursive: true })
  console.log('Removed ' + name)
}
