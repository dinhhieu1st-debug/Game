# UI Design System · Premium Game Lounge

Design tokens and the private members lounge theme are implemented in `lounge.css` over the shared component foundation in `premium.css`. The visual language uses ink, emerald felt, champagne brass and warm ivory. It applies to account, lobby, room, table, community, profile, rewards and administration views. No monetary wager or cash value is presented.

## Tokens

| Vai trò | Token | HEX |
|---|---|---|
| Nền chính | `--hq-bg` | `#0B1412` |
| Surface | `--hq-surface` | `#10211D` |
| Raised | `--hq-raised` | `#163029` |
| Floating | `--hq-float` | `#1B3B31` |
| Border | `--hq-line` | `#315448` |
| Text | `--hq-text` | `#F3F1E8` |
| Muted | `--hq-muted` | `#A1B3A9` |
| Soft jade | `--hq-jade` | `#B8E2C8` |
| Jade ink | `--hq-jade-ink` | `#15372B` |
| Champagne | `--hq-gold` | `#DFC27D` |
| Error | `--hq-red` | `#E88679` |
| Information | `--hq-blue` | `#8DB9DD` |

Spacing follows 4px increments (`--hq-space-1` through `--hq-space-8`). Radius tokens are 10/16/24px. Motion is 150ms micro and 220ms UI. Focus uses a visible gold outline; reduced-motion preference is honored.

## Typography

System stack: system-ui, Segoe UI, Arial. No external font download is used, so Vietnamese glyphs come from the platform's native Unicode font and do not depend on a delayed third-party font. Display headings now use the same Vietnamese-capable sans stack; card pips may retain a serif face. Text source strings are UTF-8 and known question-mark substitutions in room UI/API messages are corrected.

## Component behavior

- Buttons have hover/active/focus/disabled baseline; async loading/label behavior is not consistently implemented.
- Inputs/selects inherit type, get visible focus; forms still need consistent inline validation and error semantics.
- Tabs are horizontally scrollable on desktop/tablet and replaced by a mobile bottom nav at 760px.
- Panels/cards use consistent surfaces, border and shadow.
- Actual playing cards remain SVG assets; selection state has outline and elevation.
- `hidden` is made explicit with `display:none` to avoid cascade collisions.
- Toast is existing status region; modal/drawer/tooltip/skeleton components are not yet implemented.

This is a foundation, not a complete component library or contrast certification. Contrast must be measured after final screen compositions.
