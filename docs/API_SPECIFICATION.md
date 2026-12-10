# API specification (observed routes)

All account routes use the `sam_session` HttpOnly cookie. JSON errors are returned with an HTTP error status. Exact error strings may change; clients should display the `error` field.

| Route | Method | Access | Behavior |
|---|---|---|---|
| `/api/health` | GET | Public | Worker health response |
| `/api/register`, `/api/login` | POST | Public | Create account/session; authenticate |
| `/api/logout`, `/api/me` | POST / GET | Session | Revoke session; return current account |
| `/api/rooms` | GET / POST | Session | List waiting rooms; create room |
| `/api/rooms/:code/:action` | GET / POST | Session | Forward state/join/leave/start/next-round/play/pass/Sâm decision/WebSocket to room DO |
| `/api/my-room` | GET | Session | Restore a room via D1 player ID projection |
| `/api/users?q=` | GET | Session | Search players, respecting blocks |
| `/api/invitations` | GET / POST | Session | List/send room invitations |
| `/api/invitations/:id/:accept-or-decline` | POST | Session | Accept/decline invitation |
| `/api/profile` | GET / PATCH | Session | Read/update own profile |
| `/api/profile/:id`, `/api/leaderboard` | GET | Public/session-bound data | Public profile and ranking |
| `/api/history` | GET | Session | Own match history |
| `/api/friends*`, `/api/blocks*`, `/api/reports`, `/api/notifications*` | GET / POST / DELETE | Session | Social, moderation and notice actions |
| `/api/missions*`, `/api/store*`, `/api/inventory*` | GET / POST | Session | Missions, cosmetic purchase/equip |
| `/api/admin/*` | GET / POST | Server-checked admin role | Dashboard, users, rooms, reports and logs |

Room action payloads: `play` accepts `{cards:[{value,suit}]}`; Sâm decision accepts `{choice:'call'|'pass'}`. Creation accepts name, gameType and maxPlayers. Room IDs are generated as ten characters for new rooms; older six-character IDs remain accepted.

## Missing API contracts

No OpenAPI schema, request-size budget, rate-limit response contract, stable error-code catalogue, action ID/sequence protocol, pagination cursors or API versioning exists yet. Validate all routes against implementation before publishing a public client SDK.
