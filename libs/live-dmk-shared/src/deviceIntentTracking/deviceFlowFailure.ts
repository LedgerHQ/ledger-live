import type { DeviceModelId } from "@ledgerhq/types-devices";
import {
  ConnectDeviceUIStateTypes,
  type ConnectDeviceUIState,
  type KnownDevice,
} from "../connectDevice/types";
import {
  AppInteractionRequiredStateType,
  BlockingStateType,
  DeviceInteractionRequiredType,
  FinalStateType,
  isRetryableState,
  LoadingStateType,
  RetryableStateType,
  type EnsureAppReadyState,
} from "../device-action/EnsureAppReady/state";
import {
  ConnectNewDeviceUIStateTypes,
  type ConnectNewDeviceUIState,
} from "../connectNewDevice/types";
import {
  type BaseConnectionError,
  BaseConnectionErrorTypes,
  type BaseDiscoveryError,
  BaseDiscoveryErrorTypes,
  type ConnectionErrorUIState,
  ConnectivityUIStateTypes,
  type DiscoveryErrorUIState,
  type UnknownErrorUIState,
} from "../deviceConnectivity/types";

export type DeviceFlowTransport = "ble" | "usb";

export type DeviceFlowDevice = Readonly<{
  modelId: DeviceModelId;
  transport: DeviceFlowTransport;
}>;

export const DeviceFlowFailureType = {
  DiscoveryError: "DiscoveryError",
  ConnectionError: "ConnectionError",
  ConnectDeviceUnknownError: "ConnectDeviceUnknownError",
  DeviceLocked: "DeviceLocked",
  UserRefusedOnDevice: "UserRefusedOnDevice",
  DeviceBusy: "DeviceBusy",
  DeviceDeprecatedBlocking: "DeviceDeprecatedBlocking",
  DeviceOutOfStorageSpace: "DeviceOutOfStorageSpace",
  UnsupportedFirmwareVersion: "UnsupportedFirmwareVersion",
  UnsupportedApplication: "UnsupportedApplication",
  UnsupportedFeature: "UnsupportedFeature",
  WrongDeviceForAccount: "WrongDeviceForAccount",
  DeviceNotOnboarded: "DeviceNotOnboarded",
  InvalidProvider: "InvalidProvider",
  ConnectAppError: "ConnectAppError",
  DeviceDisconnected: "DeviceDisconnected",
  InvalidOperation: "InvalidOperation",
} as const;

export type DeviceFlowFailureType =
  (typeof DeviceFlowFailureType)[keyof typeof DeviceFlowFailureType];

/**
 * Error screen displayed by the Device Intent Executor, captured when it is shown.
 * `countsAsFailure` decides whether closing the flow on it is reported as
 * `deviceflow_failed` or `deviceflow_aborted`.
 */
export type DeviceFlowFailure = Readonly<{
  failureType: DeviceFlowFailureType;
  countsAsFailure: boolean;
  subError?: string;
  subErrorCause?: string;
  modelId?: DeviceModelId;
  transport?: DeviceFlowTransport;
}>;

export type DeviceFlowFailureProperties = Readonly<{
  failureType?: DeviceFlowFailureType;
  subError?: string;
  subErrorCause?: string;
  modelId?: DeviceModelId;
  transport?: DeviceFlowTransport;
}>;

const UNKNOWN_ERROR_NAME = "Unknown";

const STATUS_WORD_PATTERN = /^[0-9a-f]{4}$/i;
const SECURE_CHANNEL_STATUS_WORD_PATTERN = /^Invalid status code: 0x([0-9a-f]{4})$/i;
const NATIVE_HID_REASON_PATTERN = /^[A-Za-z]{1,32}$/;

const SECURE_CHANNEL_CAUSE_BY_FIXED_MESSAGE = new Map([
  ["Connection closed unexpectedly", "WebSocketClosed"],
  ["Device is locked", "DeviceLocked"],
  ["User refused on the device", "RefusedByUser"],
  ["App already installed", "AppAlreadyInstalled"],
  ["Out of memory", "OutOfMemory"],
]);

function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${String(value)}`);
}

/** Identifies an error with its DMK `_tag`, else its `name`. Never uses the unbounded `message`. */
export function getErrorName(error: unknown): string {
  if (typeof error !== "object" || error === null) return UNKNOWN_ERROR_NAME;
  if ("_tag" in error && typeof error._tag === "string") return error._tag;
  if ("name" in error && typeof error.name === "string") return error.name;
  return UNKNOWN_ERROR_NAME;
}

function getStatusWord(code: unknown): string | undefined {
  if (typeof code === "string" && STATUS_WORD_PATTERN.test(code)) return code.toLowerCase();
  const isTwoBytesCode = typeof code === "number" && Number.isInteger(code) && code >= 0;
  if (isTwoBytesCode && code <= 0xffff) return code.toString(16).padStart(4, "0");
  return undefined;
}

function getErrorCodeStatusWord(error: object): string | undefined {
  const ownStatusWord = "errorCode" in error ? getStatusWord(error.errorCode) : undefined;
  if (ownStatusWord) return ownStatusWord;

  const originalError = "originalError" in error ? error.originalError : undefined;
  if (typeof originalError !== "object" || originalError === null) return undefined;
  return "errorCode" in originalError ? getStatusWord(originalError.errorCode) : undefined;
}

/** Maps every `originalError` shape that DMK `ConnectToSecureChannelTask` creates. */
function getSecureChannelErrorCause(originalError: unknown): string {
  if (typeof originalError === "string") {
    const isConnectionFailure = originalError.startsWith("Invalid WebSocket connection");
    return isConnectionFailure ? "WebSocketConnectionFailed" : "InvalidServerData";
  }
  if (typeof originalError !== "object" || originalError === null) return UNKNOWN_ERROR_NAME;
  if ("_tag" in originalError && typeof originalError._tag === "string") {
    return originalError._tag;
  }
  if (!("errorMessage" in originalError) || typeof originalError.errorMessage !== "string") {
    return UNKNOWN_ERROR_NAME;
  }

  const { errorMessage } = originalError;
  const statusWord = SECURE_CHANNEL_STATUS_WORD_PATTERN.exec(errorMessage)?.[1];
  if (statusWord) return statusWord.toLowerCase();
  if (errorMessage.startsWith("Invalid message received")) return "InvalidServerMessage";
  return SECURE_CHANNEL_CAUSE_BY_FIXED_MESSAGE.get(errorMessage) ?? "WebSocketOrServerError";
}

/**
 * Identifies the cause that an error keeps in a nested field: the wrapped error, an APDU
 * status word or a native reason. Never uses a message, a URL or server text.
 */
function getErrorCause(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;

  switch (getErrorName(error)) {
    case "SecureChannelError":
      return getSecureChannelErrorCause("originalError" in error ? error.originalError : undefined);
    case "HidTransportSendApduUnknownError": {
      const nativeReason = "err" in error ? error.err : undefined;
      const isBoundedReason =
        typeof nativeReason === "string" && NATIVE_HID_REASON_PATTERN.test(nativeReason);
      return isBoundedReason ? nativeReason : undefined;
    }
    case "TransportStatusError":
      return "statusCode" in error ? getStatusWord(error.statusCode) : undefined;
    default:
      return getErrorCodeStatusWord(error);
  }
}

/**
 * Identifies a Connect Device error with its type, or with the wrapped error when the
 * type is `unknown`, which is the only type desktop emits.
 */
export function getConnectDeviceSubError(error: BaseDiscoveryError | BaseConnectionError): string {
  const isUnknownType =
    error.type === BaseDiscoveryErrorTypes.Unknown ||
    error.type === BaseConnectionErrorTypes.Unknown;
  if (!isUnknownType) return error.type;
  return error.error === undefined ? UNKNOWN_ERROR_NAME : getErrorName(error.error);
}

type GetDeviceFlowTransport = (
  transportId: KnownDevice["transport"] | undefined,
) => DeviceFlowTransport | undefined;

type ConnectivityErrorUIState =
  | DiscoveryErrorUIState<BaseDiscoveryError>
  | ConnectionErrorUIState<BaseConnectionError>
  | UnknownErrorUIState;

/** The error screen of a connectivity error state, shared by every connectivity flow. */
export function getConnectivityErrorFailure(
  state: ConnectivityErrorUIState,
  getTransport: GetDeviceFlowTransport,
): DeviceFlowFailure {
  switch (state.type) {
    case ConnectivityUIStateTypes.DiscoveryError:
      return {
        failureType: DeviceFlowFailureType.DiscoveryError,
        countsAsFailure: state.retry === undefined,
        subError: getConnectDeviceSubError(state.error),
        transport: getTransport(state.error.transportId),
      };
    case ConnectivityUIStateTypes.ConnectionError:
      return {
        failureType: DeviceFlowFailureType.ConnectionError,
        // Known pairing errors are user-fixable; an unknown one counts as failed even with Retry.
        countsAsFailure: state.error.type === BaseConnectionErrorTypes.Unknown,
        subError: getConnectDeviceSubError(state.error),
        modelId: state.device.deviceModelId,
        transport: getTransport(state.device.transport),
      };
    case ConnectivityUIStateTypes.UnknownError:
      return {
        failureType: DeviceFlowFailureType.ConnectDeviceUnknownError,
        countsAsFailure: true,
        subError: getErrorName(state.error),
      };
    default:
      return assertNever(state);
  }
}

export function getConnectDeviceFailure(
  state: ConnectDeviceUIState<BaseDiscoveryError, BaseConnectionError>,
  getTransport: GetDeviceFlowTransport,
): DeviceFlowFailure | null {
  switch (state.type) {
    case ConnectDeviceUIStateTypes.DiscoveryError:
    case ConnectDeviceUIStateTypes.ConnectionError:
    case ConnectDeviceUIStateTypes.UnknownError:
      return getConnectivityErrorFailure(state, getTransport);
    case ConnectDeviceUIStateTypes.Loading:
    case ConnectDeviceUIStateTypes.NoKnownDevice:
    case ConnectDeviceUIStateTypes.Discovering:
    case ConnectDeviceUIStateTypes.WaitingForSelectedDevice:
    case ConnectDeviceUIStateTypes.Connecting:
    case ConnectDeviceUIStateTypes.Connected:
      return null;
    default:
      return assertNever(state);
  }
}

/** The error screen of a Connect New Device state, with the same rules as Connect Device. */
export function getConnectNewDeviceFailure(
  state: ConnectNewDeviceUIState<BaseDiscoveryError, BaseConnectionError>,
  getTransport: GetDeviceFlowTransport,
): DeviceFlowFailure | null {
  switch (state.type) {
    case ConnectNewDeviceUIStateTypes.DiscoveryError:
    case ConnectNewDeviceUIStateTypes.ConnectionError:
    case ConnectNewDeviceUIStateTypes.UnknownError:
      return getConnectivityErrorFailure(state, getTransport);
    case ConnectNewDeviceUIStateTypes.Discovering:
    case ConnectNewDeviceUIStateTypes.Connecting:
    case ConnectNewDeviceUIStateTypes.Connected:
    case ConnectNewDeviceUIStateTypes.Done:
    case ConnectNewDeviceUIStateTypes.Terminated:
      return null;
    default:
      return assertNever(state);
  }
}

function getEnsureAppReadyFailureType(state: EnsureAppReadyState): DeviceFlowFailureType | null {
  switch (state.type) {
    case LoadingStateType.Loading:
    case LoadingStateType.InstallingApp:
    case DeviceInteractionRequiredType.UnlockDevice:
    case DeviceInteractionRequiredType.AllowSecureConnection:
    case DeviceInteractionRequiredType.ConfirmOpenApp:
    case AppInteractionRequiredStateType.DeviceDeprecatedNonBlocking:
    case AppInteractionRequiredStateType.OutdatedAppWarning:
    case FinalStateType.Success:
      return null;
    case RetryableStateType.DeviceLocked:
      return DeviceFlowFailureType.DeviceLocked;
    case RetryableStateType.UserRefusedOnDevice:
      return DeviceFlowFailureType.UserRefusedOnDevice;
    case RetryableStateType.DeviceBusy:
      return DeviceFlowFailureType.DeviceBusy;
    case BlockingStateType.DeviceDeprecatedBlocking:
      return DeviceFlowFailureType.DeviceDeprecatedBlocking;
    case BlockingStateType.DeviceOutOfStorageSpace:
      return DeviceFlowFailureType.DeviceOutOfStorageSpace;
    case BlockingStateType.UnsupportedFirmwareVersion:
      return DeviceFlowFailureType.UnsupportedFirmwareVersion;
    case BlockingStateType.UnsupportedApplication:
      return DeviceFlowFailureType.UnsupportedApplication;
    case BlockingStateType.UnsupportedFeature:
      return DeviceFlowFailureType.UnsupportedFeature;
    case BlockingStateType.WrongDeviceForAccount:
      return DeviceFlowFailureType.WrongDeviceForAccount;
    case BlockingStateType.DeviceNotOnboarded:
      return DeviceFlowFailureType.DeviceNotOnboarded;
    case BlockingStateType.InvalidProvider:
      return DeviceFlowFailureType.InvalidProvider;
    case FinalStateType.Error:
      return DeviceFlowFailureType.ConnectAppError;
    default:
      return assertNever(state);
  }
}

export function getEnsureAppReadyFailure(
  state: EnsureAppReadyState,
  device: DeviceFlowDevice,
): DeviceFlowFailure | null {
  const failureType = getEnsureAppReadyFailureType(state);
  if (!failureType) return null;

  return {
    failureType,
    countsAsFailure: !isRetryableState(state),
    subError: state.type === FinalStateType.Error ? getErrorName(state.error) : undefined,
    subErrorCause: state.type === FinalStateType.Error ? getErrorCause(state.error) : undefined,
    ...device,
  };
}

export function getDeviceDisconnectedFailure(device: DeviceFlowDevice): DeviceFlowFailure {
  return {
    failureType: DeviceFlowFailureType.DeviceDisconnected,
    countsAsFailure: true,
    ...device,
  };
}

export function getInvalidOperationFailure(error: unknown): DeviceFlowFailure {
  return {
    failureType: DeviceFlowFailureType.InvalidOperation,
    countsAsFailure: true,
    subError: getErrorName(error),
  };
}

export function getDeviceflowCancelEventName(
  failure: DeviceFlowFailure | null,
): "deviceflow_failed" | "deviceflow_aborted" {
  return failure?.countsAsFailure ? "deviceflow_failed" : "deviceflow_aborted";
}

export function getDeviceFlowFailureProperties(
  failure: DeviceFlowFailure | null,
): DeviceFlowFailureProperties {
  if (!failure) return {};

  return {
    failureType: failure.failureType,
    ...(failure.subError === undefined ? {} : { subError: failure.subError }),
    ...(failure.subErrorCause === undefined ? {} : { subErrorCause: failure.subErrorCause }),
    ...(failure.modelId === undefined ? {} : { modelId: failure.modelId }),
    ...(failure.transport === undefined ? {} : { transport: failure.transport }),
  };
}
