import React from "react";
import { EMPTY } from "rxjs";
import { createIntent } from "@features/platform-device-intent";
import { render, screen } from "@tests/test-renderer";
import { DeviceIntentExecutor } from ".";

jest.mock("@shared/ui-queued-bottom-sheet", () => ({
  ...jest.requireActual("@shared/ui-queued-bottom-sheet"),
  ...jest.requireActual("@shared/ui-queued-bottom-sheet/testing/module-mock"),
}));

jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const RN = jest.requireActual("react-native");
  return {
    ...jest.requireActual("@ledgerhq/lumen-ui-rnative"),
    BottomSheetScrollView: ({ children }: { children?: React.ReactNode }) => (
      <RN.View>{children}</RN.View>
    ),
    BottomSheetHeader: () => null,
  };
});

// The executor drives a real device: the sheet around it is what these tests are about.
jest.mock("@features/platform-device-intent/react", () => ({ DeviceIntentExecutor: () => null }));

const intent = createIntent<never, undefined, void>({
  label: "test",
  requiresConnectedDevice: true,
  delegateDeviceLockStateHandlingToExecutor: false,
  job: () => EMPTY,
  component: () => null,
});

function renderExecutor(sheet: {
  isRequestingToBeOpened: boolean;
  onDeviceSheetOpened?: () => void;
  onDeviceSheetDismissed?: () => void;
}) {
  return render(
    <DeviceIntentExecutor
      enabled
      sourceFlow="earn"
      deviceConnectionParams={{ acceptedDeviceModelIds: [] }}
      deviceInitializationInput={{
        appName: "Solana",
        dependencies: [],
        requireLatestFirmware: false,
      }}
      intent={intent}
      intentComponentExtraProps={undefined}
      onUserCancel={jest.fn()}
      {...sheet}
    />,
  );
}

describe("DeviceIntentExecutor", () => {
  it("should tell its caller when its sheet has opened, and when it has been dismissed", async () => {
    const onDeviceSheetOpened = jest.fn();
    const onDeviceSheetDismissed = jest.fn();
    const { user } = renderExecutor({
      isRequestingToBeOpened: true,
      onDeviceSheetOpened,
      onDeviceSheetDismissed,
    });

    expect(onDeviceSheetOpened).toHaveBeenCalledTimes(1);
    expect(onDeviceSheetDismissed).not.toHaveBeenCalled();

    await user.press(screen.getByTestId("queued-bottom-sheet-hidden"));

    expect(onDeviceSheetDismissed).toHaveBeenCalledTimes(1);
  });

  it("should not tell its caller that its sheet has opened while the sheet is not asked to open", () => {
    const onDeviceSheetOpened = jest.fn();

    renderExecutor({ isRequestingToBeOpened: false, onDeviceSheetOpened });

    expect(onDeviceSheetOpened).not.toHaveBeenCalled();
  });
});
