import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { disconnectLateSessions } from "./disconnectLateSessions";

const sessions = [{ sessionId: "session-1", type: "USB" }];
const appDmk = {
  listConnectedDevices: jest.fn(() => sessions),
  connect: jest.fn(() => Promise.resolve("session-1")),
  disconnect: jest.fn(() => Promise.resolve()),
};
const asDmk = (dmk: typeof appDmk) => dmk as unknown as DeviceManagementKit;
const connectArgs = { device: { id: "device-1" } } as never;

describe("disconnectLateSessions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("keeps a session that connects while the recovery runs", async () => {
    const { dmk } = disconnectLateSessions(asDmk(appDmk));

    await expect(dmk.connect(connectArgs)).resolves.toBe("session-1");
    expect(appDmk.disconnect).not.toHaveBeenCalled();
  });

  it("disconnects a session that connects once the recovery ended", async () => {
    const { dmk, setRecoveryEnded } = disconnectLateSessions(asDmk(appDmk));
    setRecoveryEnded(true);

    await dmk.connect(connectArgs);

    expect(appDmk.disconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
  });

  it("keeps a session that connects once the recovery runs again", async () => {
    const { dmk, setRecoveryEnded } = disconnectLateSessions(asDmk(appDmk));
    setRecoveryEnded(true);
    setRecoveryEnded(false);

    await dmk.connect(connectArgs);

    expect(appDmk.disconnect).not.toHaveBeenCalled();
  });

  it("leaves every other call to the app DMK", () => {
    const { dmk } = disconnectLateSessions(asDmk(appDmk));

    expect(dmk.listConnectedDevices()).toBe(sessions);
  });
});
