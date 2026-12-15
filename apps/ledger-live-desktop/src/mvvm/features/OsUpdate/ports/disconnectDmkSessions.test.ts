import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { disconnectDmkSessions } from "./disconnectDmkSessions";

function createDmk(sessions: { sessionId: string; type: string }[]) {
  return {
    listConnectedDevices: () => sessions,
    disconnect: jest.fn(() => Promise.resolve()),
  };
}

const asDmk = (dmk: ReturnType<typeof createDmk>) => dmk as unknown as DeviceManagementKit;

describe("disconnectDmkSessions", () => {
  it("disconnects every session open over the same connection", async () => {
    const dmk = createDmk([
      { sessionId: "session-1", type: "USB" },
      { sessionId: "session-2", type: "USB" },
    ]);

    await disconnectDmkSessions(asDmk(dmk));

    expect(dmk.disconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
    expect(dmk.disconnect).toHaveBeenCalledWith({ sessionId: "session-2" });
  });

  it("leaves sessions open over the other connection alone", async () => {
    const dmk = createDmk([{ sessionId: "session-1", type: "BLE" }]);

    await disconnectDmkSessions(asDmk(dmk));

    expect(dmk.disconnect).not.toHaveBeenCalled();
  });

  it("resolves even when a disconnection fails", async () => {
    const dmk = createDmk([{ sessionId: "session-1", type: "USB" }]);
    dmk.disconnect.mockRejectedValueOnce(new Error("already gone"));

    await expect(disconnectDmkSessions(asDmk(dmk))).resolves.toBeUndefined();
  });
});
