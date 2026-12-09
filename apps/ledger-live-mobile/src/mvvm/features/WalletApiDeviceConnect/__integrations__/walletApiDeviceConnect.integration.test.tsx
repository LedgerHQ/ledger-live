import React, { useEffect } from "react";
import type {
  DeviceConnectionParams,
  DeviceConnectionResult,
  DeviceExtractedContext,
} from "@features/platform-device-intent";
import { useDeviceConnectQueue } from "@features/platform-intent-connect-device/react";
import {
  DeviceModelId as DMKDeviceModelId,
  type DeviceManagementKit,
} from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { NEVER } from "rxjs";
import { act, render, waitFor } from "@tests/test-renderer";
import { DeviceConnectDrawer, type DeviceConnectRequest } from "../components/DeviceConnectDrawer";

type MockSheetProps = {
  isRequestingToBeOpened?: boolean;
  onClose?: () => void;
  onModalHide?: () => void;
  children?: React.ReactNode;
};

type MockConnectionProps = {
  deviceConnectionParams: DeviceConnectionParams;
  onConnected: (result: DeviceConnectionResult) => void;
  onClose: () => void;
};

type MockInitializerProps = {
  connectionResult: DeviceConnectionResult;
  deviceInitializationInput: { appName?: string };
  onContextInitialized: (context: DeviceExtractedContext) => void;
  onClose: () => void;
};

let latestSheetProps: MockSheetProps | undefined;
let latestConnectionProps: MockConnectionProps | undefined;
let latestInitializerProps: MockInitializerProps | undefined;
let connectionMountCount = 0;

jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const ReactModule = require("react");
  const { View } = require("react-native");
  return {
    __esModule: true,
    ...jest.requireActual("@ledgerhq/lumen-ui-rnative"),
    BottomSheetView: ({ children }: { children?: React.ReactNode }) =>
      ReactModule.createElement(View, null, children),
    BottomSheetScrollView: ({ children }: { children?: React.ReactNode }) =>
      ReactModule.createElement(View, null, children),
    BottomSheetHeader: () => null,
  };
});

jest.mock("@shared/ui-queued-bottom-sheet", () => {
  const ReactModule = require("react");
  const { View } = require("react-native");
  return {
    __esModule: true,
    QueuedBottomSheetsProvider: ({ children }: { children?: React.ReactNode }) => children,
    QueuedBottomSheet: (props: MockSheetProps) => {
      latestSheetProps = props;
      return ReactModule.createElement(View, { testID: "queued-bottom-sheet" }, props.children);
    },
  };
});

jest.mock("LLM/components/DeviceIntentExecutor/Connection", () => {
  const ReactModule = require("react");
  const { View } = require("react-native");
  function MockConnection(props: MockConnectionProps) {
    latestConnectionProps = props;
    ReactModule.useEffect(() => {
      connectionMountCount += 1;
    }, []);
    return ReactModule.createElement(View, { testID: "die-connection" });
  }
  return {
    __esModule: true,
    default: MockConnection,
  };
});

jest.mock("LLM/components/DeviceIntentExecutor/ContextInitializer", () => {
  const ReactModule = require("react");
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: (props: MockInitializerProps) => {
      latestInitializerProps = props;
      return ReactModule.createElement(View, { testID: "die-context-initializer" });
    },
  };
});

const makeConnectionResult = (): DeviceConnectionResult => ({
  sessionId: "session-1",
  connectedDevice: {
    id: "dmk-device-1",
    name: "Ledger Stax",
    modelId: DMKDeviceModelId.STAX,
    type: "BLE",
    sessionId: "session-1",
    transport: "RN_BLE",
  } as unknown as DeviceConnectionResult["connectedDevice"],
  dmk: {
    getDeviceSessionState: jest.fn(() => NEVER),
  } as unknown as DeviceManagementKit,
  compatDeviceId: "device-1",
  compatDeviceName: "Ledger Stax",
  compatDeviceWired: false,
});

const makeExtractedContext = (appName: string, version: string): DeviceExtractedContext => ({
  currentOsVersion: "1.4.0",
  osUpdateAvailable: false,
  currentAppName: appName,
  currentAppVersion: version,
});

const canActivateDeviceConnect = (request: DeviceConnectRequest) => request.canStart?.() ?? true;

function QueueBackedHost({
  initialRequests,
}: {
  initialRequests: readonly DeviceConnectRequest[];
}) {
  const {
    currentDeviceConnect,
    enqueueDeviceConnect,
    closeCurrentDeviceConnect,
    dismissCurrentDeviceConnect,
  } = useDeviceConnectQueue<DeviceConnectRequest>({
    canActivate: canActivateDeviceConnect,
  });

  useEffect(() => {
    initialRequests.forEach(request => enqueueDeviceConnect(request));
  }, [enqueueDeviceConnect, initialRequests]);

  if (!currentDeviceConnect) {
    return null;
  }

  return (
    <DeviceConnectDrawer
      key={currentDeviceConnect.id}
      request={currentDeviceConnect.request}
      isOpen={!currentDeviceConnect.isClosing}
      onClose={closeCurrentDeviceConnect}
      onDismissed={dismissCurrentDeviceConnect}
    />
  );
}

describe("WalletApiDeviceConnect integration", () => {
  beforeEach(() => {
    latestSheetProps = undefined;
    latestConnectionProps = undefined;
    latestInitializerProps = undefined;
    connectionMountCount = 0;
    jest.clearAllMocks();
  });

  it("runs the real connect intent through DIE, keeps the drawer mounted until dismissal, and advances FIFO", async () => {
    const firstOnSuccess = jest.fn();
    const firstOnCancel = jest.fn();
    const secondOnSuccess = jest.fn();
    const secondOnCancel = jest.fn();

    const requests: DeviceConnectRequest[] = [
      {
        appName: "BOLOS",
        devices: ["stax", "europa"],
        allowNonOnboardedDevice: true,
        manifestId: "protect-staging",
        manifestName: "Ledger Recover",
        onSuccess: firstOnSuccess,
        onCancel: firstOnCancel,
      },
      {
        appName: "BOLOS",
        devices: ["nanoX"],
        allowNonOnboardedDevice: true,
        manifestId: "second-app",
        manifestName: "Second App",
        onSuccess: secondOnSuccess,
        onCancel: secondOnCancel,
      },
    ];

    const { getByTestId, queryByTestId } = render(<QueueBackedHost initialRequests={requests} />);

    await waitFor(() => expect(getByTestId("die-connection")).toBeTruthy());
    expect(latestSheetProps?.isRequestingToBeOpened).toBe(true);
    expect(latestConnectionProps?.deviceConnectionParams).toEqual({
      acceptedDeviceModelIds: [DMKDeviceModelId.STAX, DMKDeviceModelId.FLEX],
    });

    act(() => {
      latestConnectionProps?.onConnected(makeConnectionResult());
    });

    await waitFor(() => expect(getByTestId("die-context-initializer")).toBeTruthy());

    act(() => {
      latestInitializerProps?.onContextInitialized(makeExtractedContext("BOLOS", "1.4.0"));
    });

    await waitFor(() => expect(firstOnSuccess).toHaveBeenCalledTimes(1));
    expect(firstOnSuccess).toHaveBeenCalledWith({
      device: {
        deviceId: "device-1",
        deviceName: "Ledger Stax",
        modelId: DeviceModelId.stax,
        wired: false,
      },
      appAndVersion: {
        name: "BOLOS",
        version: "1.4.0",
        flags: 0,
      },
    });
    expect(firstOnCancel).not.toHaveBeenCalled();

    // Drawer stays mounted with isRequestingToBeOpened=false until the sheet finishes dismissing.
    expect(latestSheetProps?.isRequestingToBeOpened).toBe(false);
    expect(connectionMountCount).toBe(1);

    act(() => {
      latestSheetProps?.onModalHide?.();
    });

    // After dismissal, the second queued request mounts with its own device model allowlist.
    await waitFor(() =>
      expect(latestConnectionProps?.deviceConnectionParams).toEqual({
        acceptedDeviceModelIds: [DMKDeviceModelId.NANO_X],
      }),
    );
    expect(latestSheetProps?.isRequestingToBeOpened).toBe(true);
    expect(connectionMountCount).toBe(2);

    act(() => {
      latestSheetProps?.onClose?.();
    });
    expect(secondOnCancel).toHaveBeenCalledTimes(1);
    expect(secondOnSuccess).not.toHaveBeenCalled();
    expect(latestSheetProps?.isRequestingToBeOpened).toBe(false);

    act(() => {
      latestSheetProps?.onModalHide?.();
    });

    await waitFor(() => expect(queryByTestId("queued-bottom-sheet")).toBeNull());
  });

  it("skips a queued request whose canStart rejects on activation without mounting DIE", async () => {
    let transportOpened = false;
    const firstOnSuccess = jest.fn(() => {
      transportOpened = true;
    });
    const secondCanStart = jest.fn(() => !transportOpened);
    const secondOnSuccess = jest.fn();
    const secondOnCancel = jest.fn();

    const requests: DeviceConnectRequest[] = [
      {
        appName: "BOLOS",
        allowNonOnboardedDevice: true,
        manifestId: "first-app",
        manifestName: "First App",
        canStart: () => !transportOpened,
        onSuccess: firstOnSuccess,
        onCancel: jest.fn(),
      },
      {
        appName: "BOLOS",
        allowNonOnboardedDevice: true,
        manifestId: "second-app",
        manifestName: "Second App",
        canStart: secondCanStart,
        onSuccess: secondOnSuccess,
        onCancel: secondOnCancel,
      },
    ];

    const { getByTestId, queryByTestId } = render(<QueueBackedHost initialRequests={requests} />);

    await waitFor(() => expect(getByTestId("die-connection")).toBeTruthy());

    act(() => {
      latestConnectionProps?.onConnected(makeConnectionResult());
    });
    await waitFor(() => expect(getByTestId("die-context-initializer")).toBeTruthy());
    act(() => {
      latestInitializerProps?.onContextInitialized(makeExtractedContext("BOLOS", "1.4.0"));
    });

    await waitFor(() => expect(firstOnSuccess).toHaveBeenCalledTimes(1));
    expect(latestSheetProps?.isRequestingToBeOpened).toBe(false);

    act(() => {
      latestSheetProps?.onModalHide?.();
    });

    await waitFor(() => expect(queryByTestId("queued-bottom-sheet")).toBeNull());
    expect(secondCanStart).toHaveBeenCalledTimes(1);
    expect(connectionMountCount).toBe(1);
    expect(secondOnSuccess).not.toHaveBeenCalled();
    expect(secondOnCancel).not.toHaveBeenCalled();
  });
});
