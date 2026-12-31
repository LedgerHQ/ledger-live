// oxlint-disable typescript/consistent-type-assertions
import type { ConnectedDevice } from "@ledgerhq/device-management-kit";
import { restoreSingleSession, type SingleSessionDmk } from "./restoreSingleSession";

const setup = (sessionIds: string[]) => {
  const dmk = {
    listConnectedDevices: jest.fn(() =>
      sessionIds.map(sessionId => ({ sessionId }) as ConnectedDevice),
    ),
    disconnect: jest.fn(() => Promise.resolve()),
    disableDeviceSessionRefresher: jest.fn(() => () => undefined),
  };
  return dmk as typeof dmk & SingleSessionDmk;
};

describe("restoreSingleSession", () => {
  it("keeps the kept session with its refresher stopped and disconnects the others", () => {
    const dmk = setup(["active", "other"]);

    restoreSingleSession(dmk, { keptSessionId: "active", isBusy: () => false });

    expect(dmk.disableDeviceSessionRefresher).toHaveBeenCalledWith({
      sessionId: "active",
      blockerId: "single-session",
    });
    expect(dmk.disconnect).toHaveBeenCalledTimes(1);
    expect(dmk.disconnect).toHaveBeenCalledWith({ sessionId: "other" });
  });

  it("keeps a busy session open so its job goes on", () => {
    const dmk = setup(["active", "busy"]);

    restoreSingleSession(dmk, { keptSessionId: "active", isBusy: id => id === "busy" });

    expect(dmk.disconnect).not.toHaveBeenCalled();
    expect(dmk.disableDeviceSessionRefresher).toHaveBeenCalledWith({
      sessionId: "busy",
      blockerId: "single-session",
    });
  });

  it("disconnects every idle session when none is kept", () => {
    const dmk = setup(["a", "b"]);

    restoreSingleSession(dmk, { keptSessionId: null, isBusy: () => false });

    expect(dmk.disconnect).toHaveBeenCalledTimes(2);
  });

  it("goes on when a session closed meanwhile", () => {
    const dmk = setup(["closed", "other"]);
    dmk.disableDeviceSessionRefresher.mockImplementation(() => {
      throw new Error("session not found");
    });

    expect(() =>
      restoreSingleSession(dmk, { keptSessionId: "closed", isBusy: () => false }),
    ).not.toThrow();
    expect(dmk.disconnect).toHaveBeenCalledWith({ sessionId: "other" });
  });
});
