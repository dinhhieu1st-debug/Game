# Room leave and forfeiture policies

Policy version: 2. Active forfeiture preserves the match participant and seat while ending room membership.

| Room/match state | Request | Policy |
|---|---|---|
| WAITING, non-owner | Leave | Remove the room membership and waiting seat; preserve account and prior history; broadcast the new roster. |
| WAITING, owner with members remaining | Leave | Transfer host to the earliest connected member, otherwise the earliest remaining member; record an audit event. |
| WAITING, last member | Leave | Close the room, clear owner, retain a cleanup alarm and update the D1 room row. |
| WAITING, inactive for 24 hours | Expiry alarm or late request | Close the room, notify current sockets, reject new joins, then remove DO snapshot and expire D1 metadata after a further 24 hours. |
| PLAYING / SAM_CHECK | Leave / forfeit | Remove the account from room membership, mark its match participant FORFEITED, and retain player order, hand, seat and turn index. If the owner leaves, transfer room ownership to a connected remaining member where possible. The departed participant cannot read state or issue actions. |
| Forfeited participant's turn | Server timeout | Use existing game-specific timeout behavior through normal server validation: make the legal opening/lowest single when leading, or pass when responding; preserve Sam's forced-high-single and Tien Len opening-card rules. The server never removes a seat or adds an invented forfeiture penalty. |
| FINISHED | Leave | Remove room membership but retain match participants, results and history. Transfer host to a remaining member. When no members remain, schedule state cleanup after 24 hours. |
| CLOSED | Leave/reconnect | Closed rooms reject joins and new sockets; the close notification returns current clients to the lobby. Durable state expires after 24 hours. |
| Any state, caller already left | Repeat leave | Return {ok:true, alreadyLeft:true} with no second transition. |
| Non-member reads state or opens a socket | Read/connect | Reject with 403/410. A removed socket receives a room-removed event and is closed. |
| Any state, player logs out while in a room | Logout | Ask for leave/forfeit confirmation, complete the server leave transition first, then revoke the session. On transient leave/logout failure, keep the signed-in UI state so the player can retry. A confirmed stale/closed room reference can be cleared. |

The confirmation shown before active forfeiture explains that the seat and cards remain and that the server will process future turns. The UI only clears local room state after a successful leave response/event. On API failure it preserves room context and permits retry.

Automated coverage verifies seat/turn preservation, membership removal, owner transfer, access denial and a legal server-only timeout play. Real-time testing from separate authenticated browsers is still outstanding. No penalty beyond the game's existing final settlement is added.
