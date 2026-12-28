# @shared/ui-floating-button

> [!CAUTION]
> **Status: UNSTABLE** — In active development; API may change without notice.

Draggable floating button primitives shared across Ledger Wallet Desktop and Mobile (debug tools and overlays).

## Exports

- `.` (`@shared/ui-floating-button`):
  - `FloatingButton` — universal draggable floating container (`FloatingButton.web.tsx` with Lumen tokens, mouse drag, viewport clamping, and optional `localStorage` persistence; `FloatingButton.native.tsx` with `Animated.View` and safe-area clamping).
  - `FLOATING_BUTTON_Z_INDEX` — shared z-index constant (`999`) for floating debug overlays.
- `./native` (`@shared/ui-floating-button/native`):
  - `useDraggablePosition` — React Native `PanResponder` + `Animated.ValueXY` hook for composite draggable overlays such as `MockServerFloatingBar`.
