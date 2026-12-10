# Deployment version audit

Audit date: 2026-12-10.

| Item | Observed value | Evidence / limitation |
|---|---|---|
| Production URL | `https://ame.dinhhieu1st.workers.dev/` | Public HTTP GET returned 200 before this audit's changes. |
| Health endpoint | `/api/health` | Returned 200 and `{"ok":true}`. |
| Cloudflare Worker | `ame` | `wrangler.jsonc`, Wrangler deployment listing. |
| Worker entry | `worker.js` | Wrangler configuration. |
| Assets | repository root | Wrangler static asset binding `ASSETS`. |
| D1 | `game-db` | Database ID is configured in `wrangler.jsonc`; no data query performed. |
| Durable Object | `GameRoom` via `ROOMS` | Configured in Wrangler. |
| Last observed production version before this phase | `aa02a82b-cee4-4b92-91ff-fcbe1da3f9bc` | `npx wrangler deployments list`; 100% traffic. |
| Source SHA reported by Cloudflare | unavailable | Deployment source shown as `Unknown`; no build provenance in repo. |
| Git baseline | `5b858f0` | Branch `feature/premium-game-platform` immediately before starting this work. |
| Working branch | `feature/full-product-completion` | Created from the observed baseline. |

The public site and current source are checked as separate evidence. A successful health response does not prove account, room, WebSocket, or gameplay mutations work. After a verified deployment, append the resulting Cloudflare Version ID and HTTP smoke results here; do not imply that Version IDs are Git commits.
