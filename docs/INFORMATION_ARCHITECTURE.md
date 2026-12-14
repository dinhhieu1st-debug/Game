# Information architecture

Navigation remains a single-page HTML shell, with dedicated deep links for the two live room states. The server still authenticates access to private room state; a route code alone grants no access.

| Route | View | Data / status |
| `#/rooms` | Sảnh and room list | API-backed; create/join |
| `#/room/:roomId` | Phòng chờ | API-backed; membership and ready state |
| `#/game/:roomId` | Bàn chơi online | API-backed; live authoritative room state |
| `#/practice` | Bàn luyện tập | Local browser practice |
| `#/practice` | Bàn luyện tập | Local browser practice |
| `#/online` | Online entry | Brief entry screen linking to the room lobby |
| `#/offline` | Luyện tập | Local browser practice |
| `#/players` | Community | Search, friends, requests, invitations, notices via API |
| `#/profile` | Hồ sơ | Profile and match history API |
| `#/leaderboard` | Xếp hạng | API-backed filters |
| `#/missions` | Nhiệm vụ | Rewards API |
| `#/events` | Bốn mùa | Existing weekly challenge API view |
| `#/collection` | Sưu tập | Store/inventory API |
| `#/admin` | Quản trị | Only shown after server role check |

Authentication is an overlay at the root URL. Lobby and table are dedicated URL states and restore through the authenticated room-state API; browser Back/Forward can move between the room and game destinations. Local practice uses `#/practice`. Admin route access triggers the server role check. Do not deep-link private room codes into public URLs without authorization checks.

Landing, password reset, settings and notification center pages are not implemented as standalone routes.
