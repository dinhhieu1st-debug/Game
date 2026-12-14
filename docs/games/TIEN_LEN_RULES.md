# Tiến Lên Miền Nam house rules currently encoded

This describes the implemented default variant. Many tables differ on cut rules, tie breaking, opening rules and special wins; the current implementation does not yet expose a selectable rules profile.

- 2–4 seats; 13 cards per seat; standard 52-card deck.
- Rank order is 3,4,5,6,7,8,9,10,J,Q,K,A,2. Suit tie-break order in the engine is spades, clubs, diamonds, hearts.
- Singles, pairs, triples, quads, straights of at least three and consecutive pair runs of at least three pairs are recognized. 2 cannot be part of a straight or pair run; A-2-3 is not treated as a low straight.
- A response must match combination type and length and beat the previous high rank/suit, unless a configured cut applies.
- Four of a kind cuts a single 2 or pair of 2s. Three consecutive pairs cut a single 2. Four or more consecutive pairs cut a pair of 2s or a quad.
- The lowest dealt card opens and must be included in the first play. The engine's low card comparator also uses the configured suit order.
- First player to empty their hand wins. Remaining-card scoring awards the winner the sum of other players' remaining cards; losers lose their remaining-card count. This is non-cash practice scoring.
- No special instant wins, betting, deposits, withdrawals or cash conversion are implemented for this mode.

The active game implementation is in `src/game/TienLenEngine.ts`; new rounds store and expose `rulesVersion: tienlen-mien-nam-v1`. This marker identifies the encoded house rules, not a signed-off regional standard.
