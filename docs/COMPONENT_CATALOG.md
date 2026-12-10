# Component catalog

| Component | Current implementation | State / gap |
|---|---|---|
| Button | `.primary`, `.secondary`, `.join-btn`, `.tab` | Focus/active/disabled; async loading pattern incomplete |
| Input / Select | Native controls and `.room-options` | Focus visible; inline error convention incomplete |
| Tab / Navigation | `.tabs`, `.mobile-nav` | Hash routes; mobile bottom nav |
| Panel | `.view-panel`, `.community-card` | Surface, border, radius, shadow |
| Room row/card | `.room-row` | API content, join action |
| Avatar | `.avatar` | Basic initials; no full profile artwork system |
| Playing card | `.real-card` plus SVG asset | Select, hover, responsive sizing |
| Toast | `#toast[role=status]` | Timed feedback; no queue/history |
| Age note | `.age-note` | Fixed desktop/mobile notice |
| Confirmation dialog | Browser `prompt`/native interactions remain in places | Replace with accessible branded dialog |
| Modal / Drawer / Tooltip / Skeleton / ErrorState | Not implemented as shared component | Build only alongside real use cases |

Do not treat the planned components in a broad product specification as existing code until implemented and tested.
