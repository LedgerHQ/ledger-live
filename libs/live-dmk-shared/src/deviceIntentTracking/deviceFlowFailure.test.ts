import {
  ApduResponse,
  DeviceDisconnectedWhileSendingError,
  GlobalCommandErrorHandler,
  SecureChannelError,
  SecureChannelErrorType,
  UnknownDeviceExchangeError,
} from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import {
  ConnectDeviceUIStateTypes,
  type ConnectDeviceUIState,
  type KnownDevice,
} from "../connectDevice/types";
import {
  ConnectNewDeviceUIStateTypes,
  type ConnectNewDeviceUIState,
} from "../connectNewDevice/types";
import {
  AppInteractionRequiredStateType,
  BlockingStateType,
  FinalStateType,
  LoadingStateType,
  RetryableStateType,
  type EnsureAppReadyState,
} from "../device-action/EnsureAppReady/state";
import {
  DeviceFlowFailureType,
  getConnectDeviceFailure,
  getConnectDeviceSubError,
  getConnectNewDeviceFailure,
  getDeviceDisconnectedFailure,
  getDeviceFlowFailureProperties,
  getDeviceflowCancelEventName,
  getEnsureAppReadyFailure,
  getErrorName,
  getIntentErrorFailure,
  getIntentflowCancelEventName,
  getInvalidOperationFailure,
  type DeviceFlowDevice,
} from "./deviceFlowFailure";
import {
  type BaseConnectionError,
  BaseConnectionErrorTypes,
  type BaseDiscoveryError,
  BaseDiscoveryErrorTypes,
} from "../deviceConnectivity/types";

type SharedConnectDeviceUIState = ConnectDeviceUIState<BaseDiscoveryError, BaseConnectionError>;

const USB_TRANSPORT_ID = "WEB-HID";
const getTransport = (transportId: KnownDevice["transport"] | undefined) => {
  if (!transportId) return undefined;
  return transportId === USB_TRANSPORT_ID ? "usb" : "ble";
};

const knownDevice: KnownDevice = {
  id: "device-id",
  name: "Ledger Flex",
  deviceModelId: DeviceModelId.europa,
  transport: "RN_BLE",
};

const device: DeviceFlowDevice = { modelId: DeviceModelId.stax, transport: "usb" };

const dmkError = { _tag: "DeviceDisconnectedWhileSendingError", message: "user-owned text" };

describe("getErrorName", () => {
  it("should return the DMK tag when the error has one", () => {
    expect(getErrorName(dmkError)).toBe("DeviceDisconnectedWhileSendingError");
  });

  it("should return the error name when the error has no DMK tag", () => {
    expect(getErrorName(new TypeError("boom"))).toBe("TypeError");
  });

  it.each([undefined, null, "boom", 42, {}])(
    "should return Unknown when the error is %p",
    error => {
      expect(getErrorName(error)).toBe("Unknown");
    },
  );
});

describe("getConnectDeviceSubError", () => {
  it("should return a specific error type as is", () => {
    expect(getConnectDeviceSubError({ type: "ble-pairing-peer-removed-pairing" })).toBe(
      "ble-pairing-peer-removed-pairing",
    );
  });

  it("should identify an unknown discovery error with its wrapped error", () => {
    expect(
      getConnectDeviceSubError({ type: BaseDiscoveryErrorTypes.Unknown, error: dmkError }),
    ).toBe("DeviceDisconnectedWhileSendingError");
  });

  it("should identify an unknown connection error with its wrapped error", () => {
    expect(
      getConnectDeviceSubError({
        type: BaseConnectionErrorTypes.Unknown,
        error: new RangeError("boom"),
      }),
    ).toBe("RangeError");
  });

  it("should return Unknown when an unknown error wraps nothing", () => {
    expect(getConnectDeviceSubError({ type: BaseConnectionErrorTypes.Unknown })).toBe("Unknown");
  });
});

describe("getConnectDeviceFailure", () => {
  it("should report a discovery error without retry as a failure", () => {
    const state: SharedConnectDeviceUIState = {
      type: ConnectDeviceUIStateTypes.DiscoveryError,
      error: { type: "bluetooth-unsupported", transportId: "RN_BLE" },
      ignore: jest.fn(),
    };

    expect(getConnectDeviceFailure(state, getTransport)).toEqual({
      failureType: DeviceFlowFailureType.DiscoveryError,
      countsAsFailure: true,
      subError: "bluetooth-unsupported",
      transport: "ble",
    });
  });

  it("should report a discovery error with retry as not a failure", () => {
    const state: SharedConnectDeviceUIState = {
      type: ConnectDeviceUIStateTypes.DiscoveryError,
      error: { type: "bluetooth-disabled-promptable" },
      retry: jest.fn(),
      ignore: jest.fn(),
    };

    expect(getConnectDeviceFailure(state, getTransport)).toMatchObject({
      failureType: DeviceFlowFailureType.DiscoveryError,
      countsAsFailure: false,
      subError: "bluetooth-disabled-promptable",
    });
  });

  it("should report an unknown connection error as a failure with the device", () => {
    const state: SharedConnectDeviceUIState = {
      type: ConnectDeviceUIStateTypes.ConnectionError,
      error: { type: BaseConnectionErrorTypes.Unknown, error: dmkError },
      device: knownDevice,
      retry: jest.fn(),
      ignore: jest.fn(),
    };

    expect(getConnectDeviceFailure(state, getTransport)).toEqual({
      failureType: DeviceFlowFailureType.ConnectionError,
      countsAsFailure: true,
      subError: "DeviceDisconnectedWhileSendingError",
      modelId: DeviceModelId.europa,
      transport: "ble",
    });
  });

  it("should report a specific connection error as not a failure", () => {
    const state: SharedConnectDeviceUIState = {
      type: ConnectDeviceUIStateTypes.ConnectionError,
      error: { type: "ble-pairing-refused" },
      device: knownDevice,
      retry: jest.fn(),
      ignore: jest.fn(),
    };

    expect(getConnectDeviceFailure(state, getTransport)).toMatchObject({
      countsAsFailure: false,
      subError: "ble-pairing-refused",
    });
  });

  it("should report the connect device unknown error state as a failure", () => {
    const state: SharedConnectDeviceUIState = {
      type: ConnectDeviceUIStateTypes.UnknownError,
      error: new SyntaxError("boom"),
    };

    expect(getConnectDeviceFailure(state, getTransport)).toEqual({
      failureType: DeviceFlowFailureType.ConnectDeviceUnknownError,
      countsAsFailure: true,
      subError: "SyntaxError",
    });
  });

  it.each<SharedConnectDeviceUIState>([
    { type: ConnectDeviceUIStateTypes.Loading },
    { type: ConnectDeviceUIStateTypes.NoKnownDevice },
    { type: ConnectDeviceUIStateTypes.Discovering, devices: [] },
    { type: ConnectDeviceUIStateTypes.WaitingForSelectedDevice, device: knownDevice },
    { type: ConnectDeviceUIStateTypes.Connecting, device: knownDevice },
    { type: ConnectDeviceUIStateTypes.Connected },
  ])("should return null for the non-error state $type", state => {
    expect(getConnectDeviceFailure(state, getTransport)).toBeNull();
  });
});

describe("getConnectNewDeviceFailure", () => {
  type SharedConnectNewDeviceUIState = ConnectNewDeviceUIState<
    BaseDiscoveryError,
    BaseConnectionError
  >;

  it("GIVEN a discovery error with retry, WHEN getting its failure, THEN it should not count as a failure", () => {
    // GIVEN
    const state: SharedConnectNewDeviceUIState = {
      type: ConnectNewDeviceUIStateTypes.DiscoveryError,
      error: { type: "bluetooth-disabled-promptable", transportId: "RN_BLE" },
      retry: jest.fn(),
      ignore: jest.fn(),
      close: jest.fn(),
    };

    // WHEN
    const failure = getConnectNewDeviceFailure(state, getTransport);

    // THEN
    expect(failure).toEqual({
      failureType: DeviceFlowFailureType.DiscoveryError,
      countsAsFailure: false,
      subError: "bluetooth-disabled-promptable",
      transport: "ble",
    });
  });

  it("GIVEN a connection error, WHEN getting its failure, THEN it should report the device", () => {
    // GIVEN
    const state: SharedConnectNewDeviceUIState = {
      type: ConnectNewDeviceUIStateTypes.ConnectionError,
      error: { type: "ble-pairing-refused" },
      device: knownDevice,
      retry: jest.fn(),
      ignore: jest.fn(),
      close: jest.fn(),
    };

    // WHEN
    const failure = getConnectNewDeviceFailure(state, getTransport);

    // THEN
    expect(failure).toEqual({
      failureType: DeviceFlowFailureType.ConnectionError,
      countsAsFailure: false,
      subError: "ble-pairing-refused",
      modelId: DeviceModelId.europa,
      transport: "ble",
    });
  });

  it("GIVEN the unknown error state, WHEN getting its failure, THEN it should count as a failure", () => {
    // GIVEN
    const state: SharedConnectNewDeviceUIState = {
      type: ConnectNewDeviceUIStateTypes.UnknownError,
      error: new SyntaxError("boom"),
    };

    // WHEN
    const failure = getConnectNewDeviceFailure(state, getTransport);

    // THEN
    expect(failure).toEqual({
      failureType: DeviceFlowFailureType.ConnectDeviceUnknownError,
      countsAsFailure: true,
      subError: "SyntaxError",
    });
  });

  it.each<SharedConnectNewDeviceUIState>([
    {
      type: ConnectNewDeviceUIStateTypes.Discovering,
      devices: [],
      scanningTransports: [],
      showDeviceNotFound: false,
    },
    { type: ConnectNewDeviceUIStateTypes.Connecting, device: knownDevice },
    { type: ConnectNewDeviceUIStateTypes.Connected, device: knownDevice },
    { type: ConnectNewDeviceUIStateTypes.Done, device: knownDevice },
    { type: ConnectNewDeviceUIStateTypes.Terminated },
  ])(
    "GIVEN the non-error state $type, WHEN getting its failure, THEN it should return null",
    state => {
      // GIVEN / WHEN / THEN
      expect(getConnectNewDeviceFailure(state, getTransport)).toBeNull();
    },
  );
});

describe("getEnsureAppReadyFailure", () => {
  it.each<[EnsureAppReadyState, string]>([
    [
      { type: RetryableStateType.DeviceLocked, retry: jest.fn() },
      DeviceFlowFailureType.DeviceLocked,
    ],
    [
      { type: RetryableStateType.UserRefusedOnDevice, retry: jest.fn() },
      DeviceFlowFailureType.UserRefusedOnDevice,
    ],
    [{ type: RetryableStateType.DeviceBusy, retry: jest.fn() }, DeviceFlowFailureType.DeviceBusy],
  ])("should report the retryable state %p as not a failure", (state, failureType) => {
    expect(getEnsureAppReadyFailure(state, device)).toEqual({
      failureType,
      countsAsFailure: false,
      subError: undefined,
      ...device,
    });
  });

  it.each<[EnsureAppReadyState, string]>([
    [{ type: BlockingStateType.DeviceNotOnboarded }, DeviceFlowFailureType.DeviceNotOnboarded],
    [{ type: BlockingStateType.InvalidProvider }, DeviceFlowFailureType.InvalidProvider],
    [
      {
        type: BlockingStateType.DeviceDeprecatedBlocking,
        decision: {
          status: "block",
          currencyName: "Bitcoin",
          deviceModelId: DeviceModelId.nanoS,
          supportEndDate: new Date("2026-01-01"),
        },
      },
      DeviceFlowFailureType.DeviceDeprecatedBlocking,
    ],
    [
      {
        type: BlockingStateType.UnsupportedApplication,
        appName: "Bitcoin",
        deviceModelId: DeviceModelId.nanoS,
      },
      DeviceFlowFailureType.UnsupportedApplication,
    ],
    [
      { type: BlockingStateType.UnsupportedFeature, deviceModelId: DeviceModelId.nanoS },
      DeviceFlowFailureType.UnsupportedFeature,
    ],
    [
      { type: BlockingStateType.UnsupportedFirmwareVersion },
      DeviceFlowFailureType.UnsupportedFirmwareVersion,
    ],
    [
      { type: BlockingStateType.WrongDeviceForAccount, accountName: "My account" },
      DeviceFlowFailureType.WrongDeviceForAccount,
    ],
    [
      { type: BlockingStateType.DeviceOutOfStorageSpace, appNames: ["Bitcoin"] },
      DeviceFlowFailureType.DeviceOutOfStorageSpace,
    ],
  ])("should report the blocking state %p as a failure", (state, failureType) => {
    expect(getEnsureAppReadyFailure(state, device)).toMatchObject({
      failureType,
      countsAsFailure: true,
    });
  });

  it("should not report the account name of a wrong device", () => {
    const failure = getEnsureAppReadyFailure(
      { type: BlockingStateType.WrongDeviceForAccount, accountName: "My account" },
      device,
    );

    expect(JSON.stringify(failure)).not.toContain("My account");
  });

  it("should report the final error as a terminal connect app error with its sub error", () => {
    expect(
      getEnsureAppReadyFailure({ type: FinalStateType.Error, error: dmkError }, device),
    ).toEqual({
      failureType: DeviceFlowFailureType.ConnectAppError,
      countsAsFailure: true,
      subError: "DeviceDisconnectedWhileSendingError",
      ...device,
    });
  });

  it.each<EnsureAppReadyState>([
    { type: LoadingStateType.Loading },
    { type: LoadingStateType.InstallingApp },
    {
      type: AppInteractionRequiredStateType.OutdatedAppWarning,
      appName: "Bitcoin",
      onContinue: jest.fn(),
    },
  ])("should return null for the non-error state $type", state => {
    expect(getEnsureAppReadyFailure(state, device)).toBeNull();
  });
});

describe("getEnsureAppReadyFailure subErrorCause", () => {
  const secureChannelUrl = "wss://scriptrunner.api.live.ledger.com/update/listApps?targetId=1";
  const statusWordResponse = (statusWord: number) =>
    new ApduResponse({
      statusCode: new Uint8Array([statusWord >> 8, statusWord & 0xff]),
      data: new Uint8Array(),
    });
  const getCause = (error: unknown) =>
    getEnsureAppReadyFailure({ type: FinalStateType.Error, error }, device)?.subErrorCause;

  it.each<[string, unknown, string]>([
    [
      "a transport error during the exchange",
      new SecureChannelError(
        new DeviceDisconnectedWhileSendingError("disconnected"),
        SecureChannelErrorType.Transport,
      ),
      "DeviceDisconnectedWhileSendingError",
    ],
    [
      "a WebSocket error",
      new SecureChannelError(
        { url: secureChannelUrl, errorMessage: "any text" },
        SecureChannelErrorType.WebSocketError,
      ),
      "WebSocketError",
    ],
    [
      "an ERROR query from the HSM",
      new SecureChannelError(
        { url: secureChannelUrl, errorMessage: "any text" },
        SecureChannelErrorType.ServerError,
      ),
      "ServerError",
    ],
    [
      "invalid data from the server",
      new SecureChannelError(
        "Received invalid APDU data: zz",
        SecureChannelErrorType.InvalidServerData,
      ),
      "InvalidServerData",
    ],
    [
      "a cause DMK does not type",
      new SecureChannelError({ url: secureChannelUrl, errorMessage: "any text" }),
      "Unknown",
    ],
  ])(
    "GIVEN a SecureChannelError from %s, WHEN getting its failure, THEN it should report the cause %p",
    (_, error, cause) => {
      // GIVEN / WHEN / THEN
      expect(getCause(error)).toBe(cause);
    },
  );

  it("GIVEN a SecureChannelError with server text, WHEN getting its failure, THEN it should not report the text or the URL", () => {
    // GIVEN
    const error = new SecureChannelError({
      url: secureChannelUrl,
      errorMessage: "App 'user-chosen name' not found",
    });

    // WHEN
    const failure = getEnsureAppReadyFailure({ type: FinalStateType.Error, error }, device);

    // THEN
    expect(JSON.stringify(failure)).not.toContain("user-chosen name");
    expect(JSON.stringify(failure)).not.toContain(secureChannelUrl);
  });

  it.each<[string, unknown, string]>([
    [
      "an UnknownDeviceExchangeError",
      GlobalCommandErrorHandler.handle(statusWordResponse(0x6982)),
      "6982",
    ],
    ["a DeviceInternalError", GlobalCommandErrorHandler.handle(statusWordResponse(0x6e00)), "6e00"],
    ["a TransportStatusError", { name: "TransportStatusError", statusCode: 0x6985 }, "6985"],
  ])(
    "GIVEN %s, WHEN getting its failure, THEN it should report the status word %p",
    (_, error, cause) => {
      // GIVEN / WHEN / THEN
      expect(getCause(error)).toBe(cause);
    },
  );

  it.each<[string, unknown, string]>([
    ["a DeviceExchangeError", { _tag: "GlobalCommandError", errorCode: "6e00" }, "6e00"],
    [
      "an UnknownDeviceExchangeError",
      { _tag: "UnknownDeviceExchangeError", originalError: { errorCode: "6982" } },
      "6982",
    ],
    [
      "a SecureChannelError",
      { _tag: "SecureChannelError", errorType: "ServerError" },
      "ServerError",
    ],
  ])(
    "GIVEN %s from another DMK copy, WHEN getting its failure, THEN it should report the cause %p",
    (_, error, cause) => {
      // GIVEN / WHEN / THEN
      expect(getCause(error)).toBe(cause);
    },
  );

  it("GIVEN a USB HID error with a native reason, WHEN getting its failure, THEN it should report the reason", () => {
    // GIVEN
    const error = { _tag: "HidTransportSendApduUnknownError", err: "DeviceBusy" };

    // WHEN
    const cause = getCause(error);

    // THEN
    expect(cause).toBe("DeviceBusy");
  });

  it.each<[string, unknown]>([
    [
      "an UnknownDeviceExchangeError without a status word",
      new UnknownDeviceExchangeError(new Error("boom")),
    ],
    [
      "a USB HID error with an unknown reason",
      { _tag: "HidTransportSendApduUnknownError", err: "Device busy: id 42" },
    ],
    ["a TransportStatusError without a numeric status code", { name: "TransportStatusError" }],
    [
      "a SecureChannelError with an errorType DMK does not define",
      { _tag: "SecureChannelError", errorType: "NotAnErrorType" },
    ],
  ])("GIVEN %s, WHEN getting its failure, THEN it should report the cause Unknown", (_, error) => {
    // GIVEN / WHEN / THEN
    expect(getCause(error)).toBe("Unknown");
  });

  it.each<[string, unknown]>([
    ["an error with no nested cause", dmkError],
    ["an error code outside a DMK device exchange error", { name: "AppError", errorCode: "text" }],
  ])("GIVEN %s, WHEN getting its failure, THEN it should report no cause", (_, error) => {
    // GIVEN / WHEN / THEN
    expect(getCause(error)).toBeUndefined();
  });
});

describe("executor failures", () => {
  it("should report a disconnection as a failure with the device", () => {
    expect(getDeviceDisconnectedFailure(device)).toEqual({
      failureType: DeviceFlowFailureType.DeviceDisconnected,
      countsAsFailure: true,
      ...device,
    });
  });

  it("GIVEN a disconnection reported by a wrapped DMK error, WHEN getting its failure, THEN it should report the tag, the cause and the device", () => {
    // GIVEN
    const error = {
      _tag: "SecureChannelError",
      originalError: { _tag: "SendApduEmptyResponseError" },
    };

    // WHEN
    const failure = getDeviceDisconnectedFailure(device, error);

    // THEN
    expect(failure).toEqual({
      failureType: DeviceFlowFailureType.DeviceDisconnected,
      countsAsFailure: true,
      subError: "SecureChannelError",
      subErrorCause: "SendApduEmptyResponseError",
      ...device,
    });
  });

  it("GIVEN a disconnection reported by an Error that wraps a DMK error in its cause, WHEN getting its failure, THEN it should report the wrapped tag as the cause", () => {
    // GIVEN
    const error = new Error("DeviceDisconnectedWhileSendingError", {
      cause: { _tag: "DeviceDisconnectedWhileSendingError" },
    });

    // WHEN
    const failure = getDeviceDisconnectedFailure(device, error);

    // THEN
    expect(failure).toEqual({
      failureType: DeviceFlowFailureType.DeviceDisconnected,
      countsAsFailure: true,
      subError: "Error",
      subErrorCause: "DeviceDisconnectedWhileSendingError",
      ...device,
    });
  });

  it("GIVEN a disconnection thrown while sending and wrapped in an UnknownDeviceExchangeError, WHEN getting its failure, THEN it should report the wrapped tag as the cause", () => {
    // GIVEN
    const error = new UnknownDeviceExchangeError(
      new DeviceDisconnectedWhileSendingError("disconnected"),
    );

    // WHEN
    const failure = getDeviceDisconnectedFailure(device, error);

    // THEN
    expect(failure).toEqual({
      failureType: DeviceFlowFailureType.DeviceDisconnected,
      countsAsFailure: true,
      subError: "UnknownDeviceExchangeError",
      subErrorCause: "DeviceDisconnectedWhileSendingError",
      ...device,
    });
  });

  it("should report an invalid operation as a failure with its sub error", () => {
    expect(getInvalidOperationFailure(new Error("boom"))).toEqual({
      failureType: DeviceFlowFailureType.InvalidOperation,
      countsAsFailure: true,
      subError: "Error",
    });
  });

  it("GIVEN a job that failed with a DMK error, WHEN getting its failure, THEN it should report the tag, the cause and the device", () => {
    // GIVEN
    const error = new SecureChannelError(
      "Invalid bulk data received",
      SecureChannelErrorType.InvalidServerData,
    );

    // WHEN
    const failure = getIntentErrorFailure(error, device);

    // THEN
    expect(failure).toEqual({
      failureType: DeviceFlowFailureType.IntentError,
      countsAsFailure: true,
      subError: "SecureChannelError",
      subErrorCause: "InvalidServerData",
      ...device,
    });
  });

  it("GIVEN a job that failed with an error without a cause, WHEN getting its failure, THEN it should report no cause", () => {
    // GIVEN / WHEN
    const failure = getIntentErrorFailure(new Error("boom"), device);

    // THEN
    expect(failure).toEqual({
      failureType: DeviceFlowFailureType.IntentError,
      countsAsFailure: true,
      subError: "Error",
      subErrorCause: undefined,
      ...device,
    });
  });
});

describe("getIntentflowCancelEventName", () => {
  it("should name a failure after the app is ready deviceflow_intent_failed", () => {
    expect(getIntentflowCancelEventName(getIntentErrorFailure(new Error("boom"), device))).toBe(
      "deviceflow_intent_failed",
    );
  });

  it("should name a failure that does not count deviceflow_intent_aborted", () => {
    const failure = { ...getIntentErrorFailure(new Error("boom"), device), countsAsFailure: false };

    expect(getIntentflowCancelEventName(failure)).toBe("deviceflow_intent_aborted");
  });
});

describe("getDeviceflowCancelEventName", () => {
  it("should name a terminal failure deviceflow_failed", () => {
    expect(getDeviceflowCancelEventName(getDeviceDisconnectedFailure(device))).toBe(
      "deviceflow_failed",
    );
  });

  it("should name a non-terminal failure deviceflow_aborted", () => {
    const failure = getEnsureAppReadyFailure(
      { type: RetryableStateType.DeviceLocked, retry: jest.fn() },
      device,
    );

    expect(getDeviceflowCancelEventName(failure)).toBe("deviceflow_aborted");
  });

  it("should name a cancel without failure deviceflow_aborted", () => {
    expect(getDeviceflowCancelEventName(null)).toBe("deviceflow_aborted");
  });
});

describe("getDeviceFlowFailureProperties", () => {
  it("should expose the failure without the internal countsAsFailure flag", () => {
    expect(getDeviceFlowFailureProperties(getDeviceDisconnectedFailure(device))).toEqual({
      failureType: DeviceFlowFailureType.DeviceDisconnected,
      modelId: DeviceModelId.stax,
      transport: "usb",
    });
  });

  it("should omit the properties the failure does not know", () => {
    const properties = getDeviceFlowFailureProperties(
      getInvalidOperationFailure(new Error("boom")),
    );

    expect(Object.keys(properties)).toEqual(["failureType", "subError"]);
  });

  it("GIVEN a failure with a cause, WHEN getting its properties, THEN it should send subErrorCause", () => {
    // GIVEN
    const failure = getEnsureAppReadyFailure(
      {
        type: FinalStateType.Error,
        error: new SecureChannelError(
          "Invalid bulk data received",
          SecureChannelErrorType.InvalidServerData,
        ),
      },
      device,
    );

    // WHEN
    const properties = getDeviceFlowFailureProperties(failure);

    // THEN
    expect(properties).toEqual({
      failureType: DeviceFlowFailureType.ConnectAppError,
      subError: "SecureChannelError",
      subErrorCause: "InvalidServerData",
      modelId: DeviceModelId.stax,
      transport: "usb",
    });
  });

  it("should return no properties when no failure is displayed", () => {
    expect(getDeviceFlowFailureProperties(null)).toEqual({});
  });
});
