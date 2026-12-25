import { activeDeviceSessionSubject } from "@ledgerhq/live-dmk-shared";
import { createTestDevice } from "../testing/testDevice";
import { createDeviceOnboardingPorts } from "./ports";

describe("createDeviceOnboardingPorts", () => {
  beforeEach(() => {
    activeDeviceSessionSubject.next(null);
  });

  it("should keep the original session id when the updater publishes a new BLE transport", async () => {
    const device = createTestDevice();
    const originalSessionId = device.sessionId;
    const ports = createDeviceOnboardingPorts({
      dmk: device.dmk,
      sessionId: originalSessionId,
      wired: false,
    });
    await ports.openSession();

    device.setSession("session-2");
    const updater = createDeviceOnboardingPorts({
      dmk: device.dmk,
      sessionId: device.sessionId,
      wired: false,
    });
    await updater.openSession();

    expect(activeDeviceSessionSubject.value?.sessionId).toBe("session-2");
    expect(ports.currentSessionId()).toBe(originalSessionId);
  });

  // Opening the same session again must keep the same Bluetooth connection.
  // A second connection would drop the one the app is using.
  it("keeps the same Bluetooth connection when the same session opens again", async () => {
    const device = createTestDevice();
    const first = createDeviceOnboardingPorts({
      dmk: device.dmk,
      sessionId: device.sessionId,
      wired: false,
    });
    await first.openSession();
    const firstConnection = activeDeviceSessionSubject.value?.transport;

    const second = createDeviceOnboardingPorts({
      dmk: device.dmk,
      sessionId: device.sessionId,
      wired: false,
    });
    await second.openSession();

    expect(activeDeviceSessionSubject.value?.transport).toBe(firstConnection);
  });
});
