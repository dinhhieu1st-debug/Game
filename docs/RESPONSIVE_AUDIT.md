# Responsive audit

Source inspection only; visual device validation remains open.

- Added safe-area padding and bottom navigation at viewport width 760px and below.
- At widths 390px and below, room settings stack and table/player labels reduce.
- Hand cards use fluid width and horizontal overflow; room lists can wrap.
- Desktop retains scrollable tab rail and centered app width.
- Landscape, virtual keyboard behavior, browser zoom and actual card selection hit targets have not been tested on devices.

Release gate: capture the required widths in `UI_SCREENSHOT_REVIEW.md` and fix any horizontal overflow or obscured controls.
