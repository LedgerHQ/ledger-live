import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import {
  createKeyRingV1DeviceBridge,
  type KeyRingV1DeviceBridgeInput,
} from "@features/platform-key-ring/v1";
import { buildDeviceConnection } from "../deviceIntents/__tests__/ledgerSyncIntentTestKit";
import { keyRingDeviceBridge } from "../keyRingDeviceBridge";

jest.mock("@features/platform-key-ring/v1", () => ({
  createKeyRingV1DeviceBridge: jest.fn(() => ({ built: "by createKeyRingV1DeviceBridge" })),
}));

const builtAtImport = jest.mocked(createKeyRingV1DeviceBridge).mock;
const importCallCount = builtAtImport.calls.length;
const bridgeInput: KeyRingV1DeviceBridgeInput = builtAtImport.calls[0][0];
const builtBridge = builtAtImport.results[0].value;

describe("keyRingDeviceBridge", () => {
  it("should be the v1 device bridge built from the app's device access", () => {
    expect(importCallCount).toBe(1);
    expect(keyRingDeviceBridge).toBe(builtBridge);
    expect(bridgeInput.withDevice).toBe(withDevice);
  });

  it("should run the device jobs of a device session on a DMK transport of that session", () => {
    const connection = buildDeviceConnection("session-1");

    const transport = bridgeInput.createSessionTransport(connection);

    expect(transport).toBeInstanceOf(DmkCompatTransport);
    expect(transport).toMatchObject({ dmk: connection.dmk, sessionId: "session-1" });
  });

  it("should give each device session its own transport", () => {
    const first = buildDeviceConnection("session-1");
    const second = buildDeviceConnection("session-2");

    const firstTransport = bridgeInput.createSessionTransport(first);
    const secondTransport = bridgeInput.createSessionTransport(second);

    expect(firstTransport).not.toBe(secondTransport);
    expect(firstTransport).toMatchObject({ dmk: first.dmk, sessionId: "session-1" });
    expect(secondTransport).toMatchObject({ dmk: second.dmk, sessionId: "session-2" });
  });
});
