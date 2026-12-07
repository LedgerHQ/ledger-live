import { track } from "@shared/analytics";
import type { ConnectedDevice, TransportIdentifier } from "@ledgerhq/device-management-kit";
import { rnHidTransportIdentifier } from "@ledgerhq/device-transport-kit-react-native-hid";
import type { ExecutorState } from "@features/platform-device-intent";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import {
  dmkToLedgerDeviceIdMap,
  getDeviceDisconnectedFailure,
  getDeviceFlowFailureProperties,
  getDeviceflowCancelEventName,
  getIntentErrorFailure,
  getIntentflowCancelEventName,
  getInvalidOperationFailure,
  type DeviceFlowFailure,
  type KnownDevice,
} from "@ledgerhq/live-dmk-shared";
import type { DeviceIntentTrackingProperties, SourceFlow } from "./DeviceIntentTrackingContext";

export const PAGE_CONNECT_DEVICE = {
  NoKnownDevice: "Connect Device - No Known Device",
  Discovering: "Connect Device - Discovering",
  WaitingForSelectedDevice: "Connect Device - Waiting For Device",
  Connecting: "Connect Device - Connecting",
  Connected: "Connect Device - Connected",
  DiscoveryError: "Connect Device - Discovery Error",
  ConnectionError: "Connect Device - Connection Error",
  UnknownError: "Connect Device - Unknown Error",
} as const;

/**
 * Canonical, locale-independent `button` values for Connect Device `button_clicked`
 * events. The displayed CTA label stays localized; analytics receives these stable
 * strings so the property is not fragmented across languages.
 */
export const CONNECT_DEVICE_BUTTON = {
  ConnectDevice: "Connect Device",
  BuyDevice: "Buy Device",
  Retry: "Retry",
  ContinueWithUsb: "Continue with USB",
  OpenSettings: "Open Settings",
  AllowBluetooth: "Allow Bluetooth",
  TurnOnBluetooth: "Turn On Bluetooth",
  AllowLocation: "Allow Location",
  TurnOnLocation: "Turn On Location",
  GetHelp: "Get Help",
  Close: "Close",
  DeviceNotFound: "I don't see my device",
} as const;

export const PAGE_CONNECT_APP = {
  Loading: "Connect App - Loading",
  InstallingApp: "Connect App - Installing App",
  UnlockDevice: "Connect App - Unlock Device",
  AllowSecureConnection: "Connect App - Allow Secure Connection",
  ConfirmOpenApp: "Connect App - Confirm Open App",
  DeviceDeprecatedWarning: "Connect App - Device Deprecated Warning",
  OutdatedAppWarning: "Connect App - Outdated App Warning",
  DeviceLocked: "Connect App - Device Locked",
  UserRefused: "Connect App - User Refused",
  DeviceBusy: "Connect App - Device Busy",
  DeviceNotOnboarded: "Connect App - Device Not Onboarded",
  UnsupportedFirmware: "Connect App - Unsupported Firmware",
  UnsupportedApplication: "Connect App - Unsupported Application",
  UnsupportedFeature: "Connect App - Unsupported Feature",
  DeviceDeprecatedBlocking: "Connect App - Device Deprecated Blocking",
  WrongDeviceForAccount: "Connect App - Wrong Device For Account",
  OutOfStorage: "Connect App - Out Of Storage",
  InvalidProvider: "Connect App - Invalid Provider",
  Error: "Connect App - Error",
} as const;

export const PAGE_DEVICE_ACTION = {
  Disconnected: "Device Action - Disconnected",
  UnknownIntentError: "Device Action - Unknown Intent Error",
  InvalidState: "Device Action - Invalid State",
} as const;

/**
 * Canonical, locale-independent `button` values for Connect App `button_clicked`
 * events. The displayed CTA label stays localized; analytics receives these stable
 * strings so the property is not fragmented across languages.
 */
export const CONNECT_APP_BUTTON = {
  Continue: "Continue",
  Cancel: "Cancel",
  Retry: "Retry",
  Close: "Close",
  SetUpDevice: "Set Up Device",
  UpdateFirmware: "Update Firmware",
  ContactLedgerSupport: "Contact Ledger Support",
  LearnMore: "Learn More",
  DiscoverUpgradeProgram: "Discover Upgrade Program",
  ManageApps: "Manage Apps",
  GoToSettings: "Go To Settings",
} as const;

export const DEVICE_ACTION_BUTTON = {
  Retry: CONNECT_APP_BUTTON.Retry,
  Close: CONNECT_APP_BUTTON.Close,
} as const;

export type TrackingTransport = "ble" | "usb";

export const getDeviceUxV2BaseProperties = (
  sourceFlow: SourceFlow,
  extraProperties?: DeviceIntentTrackingProperties,
) => ({
  ...extraProperties,
  sourceFlow,
  deviceUxV2: true,
});

export const getTrackingTransport = (
  transportId: TransportIdentifier | undefined,
): TrackingTransport | undefined => {
  if (!transportId) return undefined;
  return transportId === rnHidTransportIdentifier ? "usb" : "ble";
};

export const getConnectedDeviceTrackingProperties = (
  device: ConnectedDevice,
): { modelId: DeviceModelId; transport: TrackingTransport } => ({
  modelId: dmkToLedgerDeviceIdMap[device.modelId],
  transport: device.type === "USB" ? "usb" : "ble",
});

export const getExecutorStateFailure = (state: ExecutorState): DeviceFlowFailure | null => {
  switch (state.type) {
    case "deviceDisconnected":
      return getDeviceDisconnectedFailure(
        getConnectedDeviceTrackingProperties(state.device),
        state.error,
      );
    case "invalidOperation":
      return getInvalidOperationFailure(state.error);
    case "executingIntentError":
      return getIntentErrorFailure(
        state.error,
        getConnectedDeviceTrackingProperties(state.connectionResult.connectedDevice),
      );
    default:
      return null;
  }
};

/**
 * Error screens that report failures are shown only in these executor states. A report received
 * in any other state is a late emission from an unmounting screen, e.g. after a disconnection.
 */
export const acceptsScreenFailureReports = (state: ExecutorState): boolean =>
  state.type === "connectingDevice" || state.type === "initializingDeviceContext";

export const trackDeviceflowStarted = (params: {
  sourceFlow: SourceFlow;
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track(
    "deviceflow_started",
    getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
  );
};

export const trackDevicePrompted = (params: {
  sourceFlow: SourceFlow;
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track("device_prompted", getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties));
};

export const trackDeviceConnecting = (params: {
  sourceFlow: SourceFlow;
  modelId: DeviceModelId;
  transport: "ble" | "usb";
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track("device_connecting", {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    modelId: params.modelId,
    transport: params.transport,
    matchedDevice: params.modelId,
  });
};

export const trackDeviceConnected = (params: {
  sourceFlow: SourceFlow;
  modelId: DeviceModelId;
  transport: "ble" | "usb";
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track("device_connected", {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    modelId: params.modelId,
    transport: params.transport,
    matchedDevice: params.modelId,
  });
};

export const trackAppReady = (params: {
  sourceFlow: SourceFlow;
  modelId: DeviceModelId;
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track("app_ready", {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    modelId: params.modelId,
  });
};

export const trackDeviceflowCompleted = (params: {
  sourceFlow: SourceFlow;
  modelId: DeviceModelId;
  transport: "ble" | "usb";
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track("deviceflow_completed", {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    modelId: params.modelId,
    transport: params.transport,
  });
};

export const trackDeviceflowCanceled = (params: {
  sourceFlow: SourceFlow;
  extraProperties: DeviceIntentTrackingProperties;
  failure: DeviceFlowFailure | null;
}): void => {
  track(getDeviceflowCancelEventName(params.failure), {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    ...getDeviceFlowFailureProperties(params.failure),
  });
};

export const trackIntentflowCanceled = (params: {
  sourceFlow: SourceFlow;
  extraProperties: DeviceIntentTrackingProperties;
  failure: DeviceFlowFailure;
}): void => {
  track(getIntentflowCancelEventName(params.failure), {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    ...getDeviceFlowFailureProperties(params.failure),
  });
};

export const trackDeviceSelected = (params: {
  sourceFlow: SourceFlow;
  device: KnownDevice;
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track("device_selected", {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    modelId: params.device.deviceModelId,
    transport: params.device.transport === rnHidTransportIdentifier ? "usb" : "ble",
  });
};

export const trackConnectDeviceButtonClicked = (params: {
  sourceFlow: SourceFlow;
  button: string;
  /** The error of the sheet that shows the button. */
  subError?: string;
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track("button_clicked", {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    button: params.button,
    ...(params.subError === undefined ? {} : { subError: params.subError }),
  });
};

export const trackConnectAppButtonClicked = (params: {
  sourceFlow: SourceFlow;
  modelId: DeviceModelId;
  button: string;
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track("button_clicked", {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    modelId: params.modelId,
    button: params.button,
  });
};

export const trackDeviceActionButtonClicked = (params: {
  sourceFlow: SourceFlow;
  button: string;
  modelId?: DeviceModelId;
  transport?: TrackingTransport;
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track("button_clicked", {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    button: params.button,
    ...(params.modelId ? { modelId: params.modelId } : {}),
    ...(params.transport ? { transport: params.transport } : {}),
  });
};

export const trackDrawerCloseButtonClicked = (params: {
  sourceFlow: SourceFlow;
  extraProperties: DeviceIntentTrackingProperties;
}): void => {
  track("button_clicked", {
    ...getDeviceUxV2BaseProperties(params.sourceFlow, params.extraProperties),
    button: DEVICE_ACTION_BUTTON.Close,
  });
};
