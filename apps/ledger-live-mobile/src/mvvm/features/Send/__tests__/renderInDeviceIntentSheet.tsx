import React from "react";
import { DeviceIntentExecutorHeaderContext } from "@ledgerhq/live-dmk-shared/react";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { render } from "@tests/test-renderer";

const headerContextValue = { requestHeaderOverride: () => () => undefined };

/** Renders an intent component inside the sheet chrome of the device intent executor. */
export function renderInDeviceIntentSheet(
  intentComponent: React.ReactElement,
  { onSheetClose = jest.fn(), onHeaderClosePressed = jest.fn() } = {},
) {
  const view = render(
    <QueuedBottomSheet
      isRequestingToBeOpened
      onClose={onSheetClose}
      onHeaderClosePressed={onHeaderClosePressed}
    >
      <DeviceIntentExecutorHeaderContext.Provider value={headerContextValue}>
        {intentComponent}
      </DeviceIntentExecutorHeaderContext.Provider>
    </QueuedBottomSheet>,
  );
  return { ...view, onSheetClose, onHeaderClosePressed };
}
