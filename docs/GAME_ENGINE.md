# Game engine status

## Online path

`src/game/SamLocEngine.ts` and `src/game/TienLenEngine.ts` expose pure card classification, comparison, validation and scoring operations. `src/game/turns.ts` contains a pure pass transition. `src/game/shuffle.ts` implements Fisher–Yates with crypto randomness and rejection sampling. Worker room actions call these engine functions; Durable Object owns online state.

## Current limits

- Sâm rule handling, opening, report-one constraints, instant wins and settlement are partly orchestrated in `worker.js`, not a complete pure engine.
- There is no rule-set version attached to a round.
- Offline AI and game transitions remain in `offline.js` and duplicate rules rather than calling the same complete engine.
- Bot candidate search enumerates subsets and uses a simple sort, with no difficulty levels or strategic evaluation.
- Online turn timeout and a 60-second server reconnect grace are implemented; player elimination policy and browser/network-fault acceptance remain incomplete.

## Randomness

Online and offline deck shuffles now use Web Crypto uint32 samples with rejection sampling. `SamLocEngine.shuffle` uses the same secure default; an injected random callback remains available for deterministic tests.

## Next engine work

Move start/play/pass/finish transitions into game-specific pure functions; freeze versioned rule config per round; add invalid-card, ownership, sequence and private-view invariants; unify practice with that engine; test randomized deals and complete games.
