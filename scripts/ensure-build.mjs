import { existsSync } from 'node:fs'

// A fresh checkout has no browser bundles. CI already builds them before tests.
if (!existsSync('public/assets/game-engine.js')) await import('./build-game-engine.js')
if (!existsSync('public/chess/client.js')) await import('./build-chess.js')
