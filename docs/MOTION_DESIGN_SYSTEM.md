# Motion design system

`premium.css` defines 150ms micro-interaction and 220ms UI timing tokens. Existing button/card transitions use transforms and colors; the brand stylesheet already honors `prefers-reduced-motion`.

Motion rules for future work:

- Animate confirmed server state only; never delay game-state updates for animation.
- Prefer opacity and transform, 120–220ms for controls, 300–450ms for card travel.
- Skip stale animations when a newer room `stateVersion` arrives.
- Stop decorative effects when the page is hidden; avoid continuous ambient loops.
- Keep touch response immediate and honor reduced motion.

There is no implemented sound controller or full deal/turn/victory animation system in this milestone. Do not claim those features exist.
