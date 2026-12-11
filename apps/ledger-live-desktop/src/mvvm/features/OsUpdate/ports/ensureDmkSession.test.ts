import { NEVER, of } from "rxjs";
import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { ensureDmkSession } from "./ensureDmkSession";

const discoveredDevice = { id: "discovered-1" };

function createDmk(connectedTypes: string[]) {
  return {
    listConnectedDevices: () => connectedTypes.map(type => ({ type })),
    listenToAvailableDevices: jest.fn(() => of([discoveredDevice])),
    connect: jest.fn(() => Promise.resolve("session-1")),
  };
}

const asDmk = (dmk: ReturnType<typeof createDmk>) => dmk as unknown as DeviceManagementKit;
const pendingSetup = () => new AbortController().signal;

describe("ensureDmkSession", () => {
  it("reuses the session already open over the same connection", async () => {
    const dmk = createDmk(["USB"]);

    await ensureDmkSession(asDmk(dmk), pendingSetup());

    expect(dmk.connect).not.toHaveBeenCalled();
  });

  it("connects the first discovered device when no session is open", async () => {
    const dmk = createDmk([]);

    await ensureDmkSession(asDmk(dmk), pendingSetup());

    expect(dmk.connect).toHaveBeenCalledWith({
      device: discoveredDevice,
      sessionRefresherOptions: { isRefresherDisabled: true },
    });
  });

  it("connects when the open session uses the other connection", async () => {
    const dmk = createDmk(["BLE"]);

    await ensureDmkSession(asDmk(dmk), pendingSetup());

    expect(dmk.connect).toHaveBeenCalledTimes(1);
  });

  it("stops discovering and connects nothing once aborted", async () => {
    const dmk = createDmk([]);
    dmk.listenToAvailableDevices.mockReturnValue(NEVER);
    const setup = new AbortController();

    const session = ensureDmkSession(asDmk(dmk), setup.signal);
    setup.abort();

    await expect(session).rejects.toMatchObject({ name: "AbortError" });
    expect(dmk.connect).not.toHaveBeenCalled();
  });
});
