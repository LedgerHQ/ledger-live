# @shared/ui-queued-bottom-sheet

> [!CAUTION]
> **Status: UNSTABLE.** In active development; API may change.

Shared queue-aware Lumen bottom sheet for React Native. Provides a single global FIFO queue so that only one sheet is ever open at a time, plus the Lumen `QueuedBottomSheet` UI that consumes it.

`QueuedBottomSheet` is the new Lumen-based component. The legacy `QueuedDrawer` (Flex/`react-native-modal`) stays in the app under `apps/ledger-live-mobile/src/mvvm/components/QueuedDrawer/` and is not part of this package.

Extracted so feature packages can consume a queued bottom sheet within the micro-frontend boundary, instead of using Lumen `BottomSheet` directly or reaching into the app.

## Package layout

```
src/
  adapters.ts                 ← public adapter contract + defaults
  components/                 ← public UI
  contexts/                   ← public React contexts
  hooks/                      ← public hooks
  keyboard.ts                 ← keyboard hook entry
  internals/                  ← package-private (not re-exported)
  testing/                    ← test double, exposed as `./testing` (see Testing)
  index.ts                    ← package entry
```

- `package.json` `exports` expose `"."`, `"./keyboard"`, `"./testing"` and `"./testing/module-mock"`,
  with no platform condition: the package has a single platform, so its entries are not universal.
- RN-only package: `tsconfig.json` is platform-agnostic and `tsconfig.native.json` adds
  `moduleSuffixes: [".native", ""]`. There are no `.web` files or a web tsconfig.
- Imports use unsuffixed paths; `moduleSuffixes` (package `tsconfig.native.json` and LLM
  `tsconfig.json`) resolves the remaining `*.native.*` internals.
- Avoid a same-basename `.ts` file next to a `*.native.tsx` one (Re.Pack tries `.ts` before
  `.native.tsx`).
- Private helpers live in `internals/` and are tested there.

## Design: injected adapters

The package must not depend on `libs/*`, Redux, or React Navigation. App-specific behaviour is injected through a stable `QueuedBottomSheetAdapters` object passed to `QueuedBottomSheetsProvider`:

| Adapter                     | Purpose                                                                  | App implementation                       |
| --------------------------- | ------------------------------------------------------------------------ | ---------------------------------------- |
| `useAreBottomSheetsLocked`  | Hide the close button and block backdrop dismissal during device actions | `useSelector(isModalLockedSelector)`     |
| `useIsScreenFocused`        | Close/queue-cleanup when the owning screen loses focus                   | `useIsFocused` (React Navigation)        |
| `backgroundComponentByTone` | Status-tone gradient background for a sheet                              | `bottomSheetGradientByTone`              |
| `log`                       | Debug logging                                                            | `logDrawer` (env-gated `@ledgerhq/logs`) |

Adapters default to a no-op set (unlocked, focused, no gradient, no logging), so the package works without any wiring. Pass a **stable** adapters object (module scope or `useMemo`) — the adapter functions are called as hooks per sheet.

A request the consumer drops and makes again while the previous presentation is still animating out waits for the next presentation: until then, the outgoing sheet ignores new `children` and `footer` and keeps rendering what it last rendered before the request came back (nothing, for a consumer that clears its content on close). A request held through the whole close (a backdrop press, a consumer that never drops it, `restoreOnFocus`) keeps its content until the sheet is gone. gorhom keeps the outgoing sheet mounted until its close animation ends, and content mounted into it (a field focusing itself, for one) can keep that sheet from ever reporting its dismissal.

A sheet whose screen loses focus is closed and reported through `onClose`, like any other close, so its consumer stops requesting it. Pass `restoreOnFocus` when the sheet is expected back after a round trip to another screen: the sheet is then hidden without reporting a close, and it is presented again once the screen is focused.

## Exports (native)

| Export                                                           | Description                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| `QueuedBottomSheet`                                              | Lumen bottom-sheet UI wired to the queue                            |
| `QueuedBottomSheetProps`                                         | Props for `QueuedBottomSheet`                                       |
| `QueuedBottomSheetsProvider`                                     | Mounts the queue and adapters; wrap the app once                    |
| `useQueuedBottomSheetContext`                                    | Access `addBottomSheetToQueue` / `closeAllBottomSheets`             |
| `IsInBottomSheetContext` / `IsInBottomSheetProvider`             | Know whether a subtree is inside a bottom sheet                     |
| `BottomSheetBackgroundContext`                                   | Descendants request a status-tone background                        |
| `useBottomSheetBackgroundTone`                                   | Descendants request a status-tone background on the enclosing sheet |
| `useAreBottomSheetsLocked`                                       | Whether the app locks its sheets, as during a device action         |
| `useBottomSheetFooterInset`                                      | Reserve space occupied by a sticky sheet footer                     |
| `@shared/ui-queued-bottom-sheet/keyboard`                        | Keyboard hook entry                                                 |
| `useBottomSheetKeyboardAwareInput` (from `/keyboard`)            | A plain `TextInput` lets the enclosing sheet react to the keyboard  |
| `QueuedBottomSheetAdapters` / `defaultQueuedBottomSheetAdapters` | Adapter contract and defaults                                       |

## Keyboard

Lumen inputs must register their focus with gorhom. Keep keyboard-sensitive actions in `footer`,
and reserve its measured height with `useBottomSheetFooterInset` when content can overlap it.

```tsx
import { useBottomSheetKeyboardAwareInput } from "@shared/ui-queued-bottom-sheet/keyboard";

function SheetInput() {
  const inputRef = useRef<TextInput>(null);
  const inputProps = useBottomSheetKeyboardAwareInput(inputRef);
  const footerInset = useBottomSheetFooterInset();

  return (
    <BottomSheetView style={{ paddingBottom: footerInset }}>
      <TextInput ref={inputRef} {...inputProps} />
    </BottomSheetView>
  );
}

<QueuedBottomSheet
  isRequestingToBeOpened={isOpen}
  onClose={close}
  snapPoints="fullWithOffset"
  footer={<Button onPress={save}>{t("common.save")}</Button>}
>
  <SheetInput />
</QueuedBottomSheet>
```

Do not pad dynamically sized content with the keyboard height yourself: the sheet already does it.

On Android, gorhom hands the keyboard offset to the window resize the manifest asks for, so the
footer rises by the keyboard height itself.

The keyboard does not move a dynamically sized sheet on iOS, nor on Android 15+ (edge to edge),
where the window no longer resizes. Without a footer, such a sheet makes
`useBottomSheetBottomInset()` clear the keyboard, as it starts to rise on iOS and once it is shown
on Android 15+: on iOS it becomes the keyboard height, which already covers the bottom safe area,
and on Android 15+ the safe area plus the keyboard. Content that pads with it grows the sheet over
the keyboard, on the sheet's own spring rather than the keyboard's curve. The sheet stops growing at
`maxDynamicContentSize` (by default the screen height), so tall content with an input must scroll.

## Usage

```tsx
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";

<QueuedBottomSheet
  isRequestingToBeOpened={isOpen}
  onClose={close}
  enableDynamicSizing
>
  {content}
</QueuedBottomSheet>;
```

This package is React Native only: its entries import React Native and gorhom on every platform.

## Testing

The real sheet needs the queue and the adapters the app injects at its composition root, so a view
test can't render it. This package ships the double instead of each consumer hand-rolling one:

| Export                                      | Use                                                                     |
| ------------------------------------------- | ----------------------------------------------------------------------- |
| `./testing`                                 | `QueuedBottomSheetMock`, `QUEUED_BOTTOM_SHEET_MOCK_TEST_ID`             |
| `./testing/module-mock`                     | Drop-in module replacement for a jest `moduleNameMapper`                 |

`features/flow/*` packages get it for free: `@support/jest/features-flow` maps the package to
`./testing/module-mock` in its native project, so their tests just render the view.

The double renders its children unconditionally — whether content shows while closed is the
consumer's decision, and the test should be able to assert it. It exposes open state through
`accessibilityState.expanded` (either `isRequestingToBeOpened` or `isForcingToBeOpened`), fires
`onOpened` when the sheet becomes open, and wires each close/back callback to a pressable derived
from the sheet `testID`: `-dismiss` → `onClose`, `-header-close` → `onHeaderClosePressed`,
`-backdrop` → `onBackdropPress`, `-back` → `onBack`, `-hidden` → `onModalHide` (available while
closed, because the real sheet fires it after the close animation). Sheets that pass no `testID` fall back to
`QUEUED_BOTTOM_SHEET_MOCK_TEST_ID`.

```tsx
render(<CardMoreSheet isSheetOpen onClose={onClose} />);

expect(screen.getByTestId("card-more-sheet").props.accessibilityState.expanded).toBe(true);
fireEvent.press(screen.getByTestId("card-more-sheet-dismiss"));
```

Only the sheet is replaced. A test that needs `QueuedBottomSheetsProvider`, the adapters or the
queue hooks — an app-level concern — should `jest.mock` the module itself.

`useAreBottomSheetsLocked` stays the real hook, which reads the default adapters and so never
reports a lock: a test of a consumer that holds something back while the app locks its sheets mocks
that export.
