import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { createKeyRingV1DeviceBridge } from "@features/platform-key-ring/v1";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import { keyRingDeviceBridge } from "./keyRingDeviceBridge";

jest.mock("@features/platform-key-ring/v1", () => {
  const actual = jest.requireActual("@features/platform-key-ring/v1");
  return { ...actual, createKeyRingV1DeviceBridge: jest.fn(actual.createKeyRingV1DeviceBridge) };
});

function bridgeInput() {
  const [input] = jest.mocked(createKeyRingV1DeviceBridge).mock.calls[0];
  return input;
}

describe("keyRingDeviceBridge", () => {
  it("should be the bridge built from this wiring", () => {
    expect(keyRingDeviceBridge).toBe(
      jest.mocked(createKeyRingV1DeviceBridge).mock.results[0].value,
    );
  });

  it("should reach the devices of the app client through withDevice", () => {
    expect(bridgeInput().withDevice).toBe(withDevice);
  });

  it("should reach the device of a DIE session through a transport on that session's dmk and session id", () => {
    const dmk = {} as DeviceManagementKit;

    const transport = bridgeInput().createSessionTransport({ dmk, sessionId: "session-1" });

    expect(transport).toBeInstanceOf(DmkCompatTransport);
    expect(transport).toMatchObject({ dmk, sessionId: "session-1" });
  });

  it("should give each DIE session its own transport", () => {
    const dmk = {} as DeviceManagementKit;
    const { createSessionTransport } = bridgeInput();

    const first = createSessionTransport({ dmk, sessionId: "session-1" });
    const second = createSessionTransport({ dmk, sessionId: "session-2" });

    expect(first).not.toBe(second);
    expect(second).toMatchObject({ dmk, sessionId: "session-2" });
  });
});
