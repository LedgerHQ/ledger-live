import { SecureChannelErrorType } from "@ledgerhq/device-management-kit";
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
  IntentError: "IntentError",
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
const MAX_STATUS_WORD = 0xffff;

const SECURE_CHANNEL_ERROR_TYPES = new Set<unknown>(Object.values(SecureChannelErrorType));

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

/** A DMK `errorCode`, when it is a status word. */
function getStatusWordCause(errorCode: unknown): string {
  const isStatusWord = typeof errorCode === "string" && STATUS_WORD_PATTERN.test(errorCode);
  return isStatusWord ? errorCode.toLowerCase() : UNKNOWN_ERROR_NAME;
}

/** DMK exchange errors have no common `_tag`, so the `errorCode` field identifies them. */
function isDeviceExchangeError(error: object): error is { _tag: string; errorCode: unknown } {
  return hasDmkTag(error) && "errorCode" in error;
}

function getUnknownExchangeCause(error: object): string {
  const originalError = "originalError" in error ? error.originalError : undefined;
  const hasErrorCode =
    typeof originalError === "object" && originalError !== null && "errorCode" in originalError;
  const statusWordCause = getStatusWordCause(hasErrorCode ? originalError.errorCode : undefined);
  if (statusWordCause !== UNKNOWN_ERROR_NAME) return statusWordCause;
  return hasDmkTag(originalError) ? originalError._tag : UNKNOWN_ERROR_NAME;
}

function isSecureChannelErrorType(value: unknown): value is SecureChannelErrorType {
  return SECURE_CHANNEL_ERROR_TYPES.has(value);
}

function getSecureChannelCause(error: object): string {
  const innerError = "originalError" in error ? error.originalError : undefined;
  if (hasDmkTag(innerError)) return innerError._tag;
  const errorType = "errorType" in error ? error.errorType : undefined;
  return isSecureChannelErrorType(errorType) ? errorType : UNKNOWN_ERROR_NAME;
}

function getNativeHidCause(error: object): string {
  const nativeReason = "err" in error ? error.err : undefined;
  const isKnownReason =
    typeof nativeReason === "string" && NATIVE_HID_FAILURE_REASONS.has(nativeReason);
  return isKnownReason ? nativeReason : UNKNOWN_ERROR_NAME;
}

function getTransportStatusCause(error: object): string {
  const statusCode = "statusCode" in error ? error.statusCode : undefined;
  const isStatusWord =
    typeof statusCode === "number" &&
    Number.isInteger(statusCode) &&
    statusCode >= 0 &&
    statusCode <= MAX_STATUS_WORD;
  return isStatusWord ? statusCode.toString(16).padStart(4, "0") : UNKNOWN_ERROR_NAME;
}

/**
 * Identifies the cause that an error keeps in a typed field: the wrapped DMK error, the secure
 * channel error type, the APDU status word or the native USB reason. Never uses a message, a URL
 * or server text.
 * A known wrapping error without a usable field gives `Unknown`, so a change of shape upstream
 * shows in Mixpanel instead of removing the property.
 * DMK errors are matched by `_tag` and fields, not `instanceof`, which fails on a second DMK copy.
 */
export function getErrorCause(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;

  switch (getErrorName(error)) {
    case "UnknownDeviceExchangeError":
      return getUnknownExchangeCause(error);
    case "SecureChannelError":
      return getSecureChannelCause(error);
    case "HidTransportSendApduUnknownError":
      return getNativeHidCause(error);
    case "TransportStatusError":
      return getTransportStatusCause(error);
    default:
      if (isDeviceExchangeError(error)) return getStatusWordCause(error.errorCode);
      return "cause" in error && hasDmkTag(error.cause) ? error.cause._tag : undefined;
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

export function getDeviceDisconnectedFailure(
  device: DeviceFlowDevice,
  error?: unknown,
): DeviceFlowFailure {
  return {
    failureType: DeviceFlowFailureType.DeviceDisconnected,
    countsAsFailure: true,
    subError: error === undefined ? undefined : getErrorName(error),
    subErrorCause: getErrorCause(error),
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

/** The error screen of a job that failed after the app was ready, with the device that ran it. */
export function getIntentErrorFailure(error: unknown, device: DeviceFlowDevice): DeviceFlowFailure {
  return {
    failureType: DeviceFlowFailureType.IntentError,
    countsAsFailure: true,
    subError: getErrorName(error),
    subErrorCause: getErrorCause(error),
    ...device,
  };
}

export function getDeviceflowCancelEventName(
  failure: DeviceFlowFailure | null,
): "deviceflow_failed" | "deviceflow_aborted" {
  return failure?.countsAsFailure ? "deviceflow_failed" : "deviceflow_aborted";
}

/** The event of a flow closed on an error screen after the app was ready. */
export function getIntentflowCancelEventName(
  failure: DeviceFlowFailure | null,
): "deviceflow_intent_failed" | "deviceflow_intent_aborted" {
  return failure?.countsAsFailure ? "deviceflow_intent_failed" : "deviceflow_intent_aborted";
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
