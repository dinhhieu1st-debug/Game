# Information architecture

Current navigation is a single-page HTML shell with views, not a multi-page application.

| Route | View | Data / status |
|---|---|---|
| `#/rooms` | Sảnh và room list | API-backed; create/join/lobby |
| `#/online` | Online entry | Brief entry screen; room table appears once a room starts |
| `#/offline` | Luyện tập | Local browser practice |
| `#/players` | Community | Search, friends, requests, invitations, notices via API |
| `#/profile` | Hồ sơ | Profile and match history API |
| `#/leaderboard` | Xếp hạng | API-backed filters |
| `#/missions` | Nhiệm vụ | Rewards API |
| `#/events` | Bốn mùa | Existing weekly challenge API view |
| `#/collection` | Sưu tập | Store/inventory API |
| `#/admin` | Quản trị | Only shown after server role check |

Authentication is an overlay at the root URL. Lobby and table are transient room states; `#/rooms` and `#/online` are restored into lobby/table only if the current room state permits. Admin route access triggers the server role check. Do not deep-link private room codes into public URLs without authorization checks.

Landing, password reset, settings and notification center pages are not implemented as standalone routes.
