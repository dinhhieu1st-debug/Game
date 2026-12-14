# Sâm Bắc house rules currently encoded

This records the implementation, not a claim that all Sâm Bắc tables use these rules. Local variants must be configured and disclosed before a round begins.

- 2–5 players; 10 cards per player; standard 52-card deck. The Worker accepts Sâm room sizes 2, 3, 4 and 5.
- Ranks order 3 through A then 2. The current Sâm engine compares combination rank and does not use suit to break ties.
- Singles, pairs, triples, four of a kind and straights of at least three are recognized. A-2-3 is recognized as the low straight; K-A-2 is invalid.
- Same type and same length are required to beat the previous combination, except a four of a kind can cut a single 2 or pair of 2s. Higher rank wins; a higher four of a kind beats a lower one.
- A 10-card straight, four 2s, a one-color hand, three triples or five pairs are encoded as instant-win candidates. Worker applies a configured priority order when multiple hands qualify.
- A pre-round 10-second window lets players call or decline Sâm. A called Sâm succeeds if the caller empties their hand before an opponent blocks the caller's play; a blocked Sâm settles a practice-point penalty.
- The seat immediately before a player who reports one must play its highest single when playing a single.
- A final play containing a 2 is rejected. Remaining-card scoring includes penalties for 2s and quads; exact values are in `SamLocEngine.calculateSettlement` and are practice points only.
- When all opponents pass, the last trick is cleared and lead returns to the player who made that trick.

**Current version marker:** newly started Sâm rounds store and expose `rulesVersion: sam-bac-v1`. The marker identifies the encoded house rules; it is not a signed-off regional standard. Still open: player-count-specific deal order, every local special case, whether all instant-win variants are accepted, pass/finish edge cases, timeout behavior, and a community-approved rules profile.
