// oxlint-disable typescript/consistent-type-assertions
import type { ConnectedDevice, DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { Subject } from "rxjs";
import type { ActiveDeviceState } from "./activeDeviceState";
import { createActiveDeviceStore } from "./createActiveDeviceStore";

const atom = { sessionId: "atom" } as ConnectedDevice;
const nanoX = { sessionId: "nano-x" } as ConnectedDevice;

const setup = () => {
  const connectedDevices = new Subject<ConnectedDevice[]>();
  const dmk = {
    listenToConnectedDevices: () => connectedDevices,
  } as unknown as Pick<DeviceManagementKit, "listenToConnectedDevices">;
  const store = createActiveDeviceStore(dmk, () => 42);
  const states: ActiveDeviceState[] = [];
  store.state$.subscribe(state => states.push(state));
  return { connectedDevices, store, states };
};

describe("createActiveDeviceStore", () => {
  it("follows the DMK sessions", () => {
    const { connectedDevices, store } = setup();

    connectedDevices.next([atom, nanoX]);

    expect(store.getState().activeSessionId).toBe("nano-x");
  });

  it("keeps when the active session closed", () => {
    const { connectedDevices, store } = setup();
    connectedDevices.next([atom, nanoX]);

    connectedDevices.next([atom]);

    expect(store.getState().disconnectedAt).toBe(42);
  });

  it("switches the active device once", () => {
    const { connectedDevices, store, states } = setup();
    connectedDevices.next([atom, nanoX]);
    const statesBefore = states.length;

    store.setActive("atom");
    store.setActive("atom");

    expect(store.getState().activeSessionId).toBe("atom");
    expect(states).toHaveLength(statesBefore + 1);
  });

  it("stops following the DMK sessions once stopped", () => {
    const { connectedDevices, store } = setup();

    store.stop();
    connectedDevices.next([atom]);

    expect(store.getState().activeSessionId).toBeNull();
  });
});
