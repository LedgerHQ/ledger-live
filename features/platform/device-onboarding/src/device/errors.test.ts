import { DeviceBusyError } from "@ledgerhq/device-management-kit";
import { isCatalogueUnreachable, isDeviceBusy, isDeviceDisconnected } from "./errors";

describe("isDeviceBusy", () => {
  it("should recognize a busy DMK session even when the error is wrapped", () => {
    expect(isDeviceBusy({ originalError: new DeviceBusyError() })).toBe(true);
  });

  it("should only match the busy reason on a native HID send error", () => {
    const tag = "HidTransportSendApduUnknownError";
    expect(isDeviceBusy({ _tag: tag, err: "DeviceBusy" })).toBe(true);
    expect(isDeviceBusy({ _tag: tag, err: "DeviceLocked" })).toBe(false);
    expect(isDeviceBusy({ _tag: tag, err: "DeviceNotFound" })).toBe(false);
    expect(isDeviceBusy({ err: "DeviceBusy" })).toBe(false);
  });

  it("should recognize a wrapped transport status without matching the message", () => {
    expect(isDeviceBusy({ cause: { statusCode: 0x6901 } })).toBe(true);
    expect(isDeviceBusy(new Error("Ledger device: UNKNOWN_ERROR (0x6901)"))).toBe(false);
  });

  it("should ignore other status words and PIN locks", () => {
    expect(isDeviceBusy({ originalError: { errorCode: "6a80" } })).toBe(false);
    expect(isDeviceBusy({ _tag: "DeviceLockedError", errorCode: "5515" })).toBe(false);
  });
});

describe("isDeviceDisconnected", () => {
  it.each([
    "DeviceDisconnectedWhileSendingError",
    "DeviceDisconnectedBeforeSendingApdu",
    "DeviceSessionNotFound",
    "DisconnectError",
    "WebHidSendReportError",
  ])("should match a %s tag", tag => {
    expect(isDeviceDisconnected({ _tag: tag })).toBe(true);
  });

  it.each(["error", "originalError", "cause", "err"] as const)(
    "should match a disconnect wrapped in %s",
    field => {
      expect(
        isDeviceDisconnected({ _tag: "SecureChannelError", [field]: { _tag: "DisconnectError" } }),
      ).toBe(true);
    },
  );

  it("should match a disconnect nested two levels deep", () => {
    expect(isDeviceDisconnected({ error: { cause: { _tag: "DisconnectError" } } })).toBe(true);
  });

  it("should ignore an error with another tag", () => {
    expect(isDeviceDisconnected({ _tag: "UnknownDAError" })).toBe(false);
  });

  it.each([new Error("boom"), undefined, null, "DisconnectError"])("should ignore %p", error => {
    expect(isDeviceDisconnected(error)).toBe(false);
  });

  it("should ignore a cyclic value", () => {
    const cyclic: { error?: unknown } = {};
    cyclic.error = cyclic;

    expect(isDeviceDisconnected(cyclic)).toBe(false);
  });
});

describe("isCatalogueUnreachable", () => {
  it("should match a fetch error", () => {
    expect(isCatalogueUnreachable({ _tag: "FetchError" })).toBe(true);
  });

  it("should match a fetch error the OS update path wraps", () => {
    expect(
      isCatalogueUnreachable({
        _tag: "ResolveOsUpdatePathError",
        originalError: { _tag: "FetchError" },
      }),
    ).toBe(true);
  });

  it.each([new Error("boom"), undefined, { _tag: "ResolveOsUpdatePathError" }])(
    "should ignore %p",
    error => {
      expect(isCatalogueUnreachable(error)).toBe(false);
    },
  );
});
