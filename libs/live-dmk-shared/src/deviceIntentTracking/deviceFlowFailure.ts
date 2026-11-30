import { DeviceExchangeError, UnknownDeviceExchangeError } from "@ledgerhq/device-management-kit";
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

const SECURE_CHANNEL_SERVER_OR_NETWORK_CAUSE = "ServerOrNetwork";

/** The reasons the RN HID native module sends when an APDU fails without a specific error. */
const NATIVE_HID_FAILURE_REASONS = new Set([
  "ApduNotWellFormatted",
  "DeviceBusy",
  "DeviceLocked",
  "NoResponse",
  "Unknown",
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

function hasDmkTag(value: unknown): value is { _tag: string } {
  return (
    typeof value === "object" && value !== null && "_tag" in value && typeof value._tag === "string"
  );
}

function getUnknownExchangeStatusWord(error: UnknownDeviceExchangeError): string | undefined {
  const { originalError } = error;
  if (typeof originalError !== "object" || originalError === null) return undefined;
  if (!("errorCode" in originalError)) return undefined;
  return typeof originalError.errorCode === "string" ? originalError.errorCode : undefined;
}

function getSecureChannelCause(error: object): string {
  const innerError = "originalError" in error ? error.originalError : undefined;
  return hasDmkTag(innerError) ? innerError._tag : SECURE_CHANNEL_SERVER_OR_NETWORK_CAUSE;
}

function getNativeHidReason(error: object): string | undefined {
  const nativeReason = "err" in error ? error.err : undefined;
  const isKnownReason =
    typeof nativeReason === "string" && NATIVE_HID_FAILURE_REASONS.has(nativeReason);
  return isKnownReason ? nativeReason : undefined;
}

function getTransportStatusWord(error: object): string | undefined {
  const statusCode = "statusCode" in error ? error.statusCode : undefined;
  return typeof statusCode === "number" ? statusCode.toString(16).padStart(4, "0") : undefined;
}

/**
 * Identifies the cause that an error keeps in a typed field: the wrapped DMK error, the APDU
 * status word or the native USB reason. Never uses a message, a URL or server text.
 */
function getErrorCause(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  if (error instanceof DeviceExchangeError) {
    return typeof error.errorCode === "string" ? error.errorCode : undefined;
  }
  if (error instanceof UnknownDeviceExchangeError) return getUnknownExchangeStatusWord(error);

  switch (getErrorName(error)) {
    case "SecureChannelError":
      return getSecureChannelCause(error);
    case "HidTransportSendApduUnknownError":
      return getNativeHidReason(error);
    case "TransportStatusError":
      return getTransportStatusWord(error);
    default:
      return undefined;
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
