# Backup and restore status

No automated D1 backup schedule, export retention policy, restore script or restore rehearsal was found. Durable Object storage export/recovery procedure is also not documented or tested.

Before production changes, the owner must establish a D1 backup/export schedule, access controls, retention, encryption-at-rest expectations, restore-point objective and recovery-point objective. A rehearsal must restore into a separate database and validate users, profiles, room metadata, history, inventory and foreign-key relationships. Active Durable Object rooms need a separate recovery policy because a D1 export does not contain their private hands/state.

**Status: NOT READY.** Do not describe the service as having verified backups until an actual restore test is recorded here.
