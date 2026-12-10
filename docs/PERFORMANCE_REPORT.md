# Performance report

No concurrent-user/load benchmark has been run. There are no measured p50/p95/p99 latency, WebSocket capacity, request-error, D1-query, room-count, CPU or cost figures in this repository.

Current structural observations:

- A Durable Object is addressed per room; game state is stored there.
- Room API state changes are serialized in the DO instance through a promise queue.
- D1 room metadata is upserted on state saves, including WebSocket presence and game actions; this may become a write bottleneck and needs measurement.
- Main room synchronization is WebSocket push with a 25-second heartbeat. Lobby discovery remains a D1 query; social invitations still refresh periodically.
- Maximum public room listing is 30 rows; admin room listing is limited to 100.

Required before launch: benchmark 10/25/50/100 concurrent players with reproducible clients; report latency/error percentiles and Cloudflare usage; test reconnect storms and a hot room; inspect D1 write/read volume and adjust metadata update cadence without weakening correctness.
