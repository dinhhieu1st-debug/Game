# Room leave policies

Policy version: 1 (waiting and post-game behavior).

| Room/match state | Request | Policy |
|---|---|---|
| WAITING, non-owner | Leave | Remove only that room membership; preserve account/history; broadcast the updated room. |
| WAITING, owner with members remaining | Leave | Transfer host to the earliest connected remaining member, otherwise earliest remaining member; record `host-transfer`; preserve member order. |
| WAITING, last member | Leave | Mark room closed, clear owner, cancel DO alarm, update D1 room metadata and close sockets not attached to members. |
| FINISHED | Leave | Remove room membership; preserve completed round history; transfer host using the same deterministic policy. |
| PLAYING / SAM_CHECK / STARTING | Leave | Reject with 409. Do not splice a live participant or mutate turn/hand state. A separate, game-specific forfeit policy is required before this can change. |
| Any state, caller already left | Repeat leave | Return `{ok:true, alreadyLeft:true}` without another state transition. |
| Non-member reads `/state` | Read room/private state | Reject with 403. |

Client behavior: request confirmation, show loading/disable while sending, retain room context on API error, and close the local socket/return to lobby only after server success.

Known limitation: explicit forfeit, owner kick/close/transfer controls, reconnect grace, two requests racing with other mutations, and end-to-end delivery were not implemented or verified in this phase. Do not infer a scoring penalty for forfeiture.
