import type { DeviceManagementKit, DiscoveredDevice } from "@ledgerhq/device-management-kit";

import { connectSession } from "./connectSession";

const device = { id: "device-a", transport: "BLE" } as DiscoveredDevice;

const createDmk = () =>
  ({
    listConnectedDevices: jest.fn(() => [
      { sessionId: "other-session", id: "device-b", transport: "BLE" },
    ]),
    disconnect: jest.fn(() => Promise.resolve()),
    connect: jest.fn(() => Promise.resolve("new-session")),
  }) as unknown as jest.Mocked<DeviceManagementKit>;

describe("connectSession", () => {
  it("ends the other sessions and keeps the refresher off by default", async () => {
    const dmk = createDmk();

    await expect(connectSession(dmk, device)).resolves.toBe("new-session");

    expect(dmk.disconnect).toHaveBeenCalledWith({ sessionId: "other-session" });
    expect(dmk.connect).toHaveBeenCalledWith({
      device,
      sessionRefresherOptions: { isRefresherDisabled: true },
    });
  });

  it("keeps the other sessions and polls the new one with multiSession", async () => {
    const dmk = createDmk();

    await connectSession(dmk, device, { pollingInterval: 5000 });

    expect(dmk.disconnect).not.toHaveBeenCalled();
    expect(dmk.connect).toHaveBeenCalledWith({
      device,
      sessionRefresherOptions: { isRefresherDisabled: false, pollingInterval: 5000 },
    });
  });
});
