# Performance report

## Premium UI milestone (2026-12-10)

No Lighthouse, Web Vitals field data, mobile device profile, or screenshot trace was collected. This is a small CSS-only foundation without a new JS framework or runtime dependency. The global font stack avoids adding a remotely fetched font, although existing `cards.css` still imports a Google font and must be evaluated before a production performance claim. LCP/INP/CLS targets are not measured and remain open.

No concurrent-user/load benchmark has been run. There are no measured p50/p95/p99 latency, WebSocket capacity, request-error, D1-query, room-count, CPU or cost figures in this repository.

Current structural observations:

- A Durable Object is addressed per room; game state is stored there.
- Room API state changes are serialized in the DO instance through a promise queue.
- D1 room metadata is upserted on state saves, including WebSocket presence and game actions; this may become a write bottleneck and needs measurement.
- Main room synchronization is WebSocket push with a 25-second heartbeat. Lobby discovery remains a D1 query; social invitations still refresh periodically.
- Maximum public room listing is 30 rows; admin room listing is limited to 100.

Required before launch: benchmark 10/25/50/100 concurrent players with reproducible clients; report latency/error percentiles and Cloudflare usage; test reconnect storms and a hot room; inspect D1 write/read volume and adjust metadata update cadence without weakening correctness.

## Full-product audit update (2026-12-10)

No new performance measurements were collected in this phase. Room readiness/leave changes add one DO state save and broadcast per readiness transition. The directory still reads D1; no polling performance, production traffic, or load capacity claim was verified. See `RELEASE_READINESS.md`.
