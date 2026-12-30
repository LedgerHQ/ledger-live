import React from "react";
import { EMPTY } from "rxjs";
import { createIntent } from "@features/platform-device-intent";
import { render, screen } from "@tests/test-renderer";
import { DeviceIntentExecutor } from ".";

const mockBottomSheetScrollView = jest.fn();
let mockShowsHeaderOverride = false;
let mockPhase = "deviceConnection";

jest.mock("@shared/ui-queued-bottom-sheet", () => ({
  ...jest.requireActual("@shared/ui-queued-bottom-sheet"),
  ...jest.requireActual("@shared/ui-queued-bottom-sheet/testing/module-mock"),
}));

jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const RN = jest.requireActual("react-native");
  return {
    ...jest.requireActual("@ledgerhq/lumen-ui-rnative"),
    BottomSheetScrollView: (props: {
      children?: React.ReactNode;
      stickyHeaderIndices?: number[];
    }) => {
      mockBottomSheetScrollView(props);
      return <RN.View>{props.children}</RN.View>;
    },
    BottomSheetHeader: () => <RN.View testID="sheet-header" />,
  };
});

// The executor drives a real device: the sheet around it is what these tests are about.
// The override toggle stands in for a state component requesting the header override.
jest.mock("@features/platform-device-intent/react", () => {
  const RN = jest.requireActual("react-native");
  const { OverrideDeviceIntentExecutorHeader } = jest.requireActual(
    "@ledgerhq/live-dmk-shared/react",
  );
  return {
    useDeviceIntentExecutorUi: () => ({
      phase: mockPhase,
      element: (
        <RN.View testID="device-intent-executor">
          {mockShowsHeaderOverride ? (
            <OverrideDeviceIntentExecutorHeader>
              <RN.View />
            </OverrideDeviceIntentExecutorHeader>
          ) : null}
        </RN.View>
      ),
    }),
  };
});

const intent = createIntent<never, undefined, void>({
  label: "test",
  requiresConnectedDevice: true,
  delegateDeviceLockStateHandlingToExecutor: false,
  job: () => EMPTY,
  component: () => null,
});

function executor(sheet: {
  isRequestingToBeOpened: boolean;
  hidden?: boolean;
  onUserCancel?: () => void;
  onDeviceSheetOpened?: () => void;
  onDeviceSheetDismissed?: () => void;
}) {
  return (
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
    />
  );
}

function renderExecutor(sheet: Parameters<typeof executor>[0]) {
  return render(executor(sheet));
}

describe("DeviceIntentExecutor", () => {
  afterEach(() => {
    mockShowsHeaderOverride = false;
    mockPhase = "deviceConnection";
    mockBottomSheetScrollView.mockClear();
  });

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

  it("should keep the leading sticky slot and the executor mounted while the header is overridden", () => {
    const sheet = { isRequestingToBeOpened: true };
    const { rerender } = renderExecutor(sheet);

    expect(screen.getByTestId("sheet-header")).toBeTruthy();
    expect(mockBottomSheetScrollView).toHaveBeenLastCalledWith(
      expect.objectContaining({ stickyHeaderIndices: [0] }),
    );

    mockShowsHeaderOverride = true;
    rerender(executor(sheet));

    expect(screen.queryByTestId("sheet-header")).toBeNull();
    expect(mockBottomSheetScrollView).toHaveBeenLastCalledWith(
      expect.objectContaining({ stickyHeaderIndices: [0] }),
    );
    expect(screen.getByTestId("device-intent-executor")).toBeTruthy();

    mockShowsHeaderOverride = false;
    rerender(executor(sheet));

    expect(screen.getByTestId("sheet-header")).toBeTruthy();
    expect(screen.getByTestId("device-intent-executor")).toBeTruthy();
  });

  it("should close its sheet while the intent runs, and keep the executor running", () => {
    mockPhase = "intentExecution";

    renderExecutor({ isRequestingToBeOpened: true, hidden: true });

    expect(screen.getByTestId("queued-bottom-sheet").props.accessibilityState).toEqual({
      expanded: false,
    });
    expect(screen.getByTestId("device-intent-executor")).toBeTruthy();
  });

  it("should keep its sheet closed once the hidden intent has ended", () => {
    mockPhase = "idle";

    renderExecutor({ isRequestingToBeOpened: true, hidden: true });

    expect(screen.getByTestId("queued-bottom-sheet").props.accessibilityState).toEqual({
      expanded: false,
    });
  });

  it("should open its sheet again when a hidden executor leaves the intent", () => {
    mockPhase = "intentError";

    renderExecutor({ isRequestingToBeOpened: true, hidden: true });

    expect(screen.getByTestId("queued-bottom-sheet").props.accessibilityState).toEqual({
      expanded: true,
    });
  });
});
