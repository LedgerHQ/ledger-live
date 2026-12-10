// oxlint-disable typescript/consistent-type-assertions
import type { ConnectedDevice } from "@ledgerhq/device-management-kit";
import {
  INITIAL_ACTIVE_DEVICE_STATE,
  onActiveDeviceSelected,
  onConnectedDevicesChanged,
} from "./activeDeviceState";

const atom = { sessionId: "atom" } as ConnectedDevice;
const nanoX = { sessionId: "nano-x" } as ConnectedDevice;
const stax = { sessionId: "stax" } as ConnectedDevice;

const connect = (...devices: ConnectedDevice[]) =>
  onConnectedDevicesChanged(INITIAL_ACTIVE_DEVICE_STATE, devices);

describe("onConnectedDevicesChanged", () => {
  it("makes the first connected device active", () => {
    expect(connect(atom).activeSessionId).toBe("atom");
  });

  it("makes a new session active and keeps the other sessions", () => {
    const state = onConnectedDevicesChanged(connect(atom), [atom, nanoX]);

    expect(state.activeSessionId).toBe("nano-x");
    expect(state.connectedDevices).toEqual([atom, nanoX]);
  });

  it("keeps the active device when another session closes", () => {
    const state = onConnectedDevicesChanged(onActiveDeviceSelected(connect(atom, nanoX), "atom"), [
      atom,
    ]);

    expect(state.activeSessionId).toBe("atom");
  });

  it("gives the active role to the most recent session left when the active one closes", () => {
    const state = onConnectedDevicesChanged(connect(atom, stax, nanoX), [atom, stax]);

    expect(state.activeSessionId).toBe("stax");
  });

  it("keeps the last active device when no session is left", () => {
    const state = onConnectedDevicesChanged(connect(atom, nanoX), []);

    expect(state.activeSessionId).toBeNull();
    expect(state.lastActiveDevice).toBe(nanoX);
  });
});

describe("onActiveDeviceSelected", () => {
  it("makes a connected device active", () => {
    const state = onActiveDeviceSelected(connect(atom, nanoX), "atom");

    expect(state.activeSessionId).toBe("atom");
    expect(state.lastActiveDevice).toBe(atom);
  });

  it("ignores a session that is not open", () => {
    const state = connect(atom);

    expect(onActiveDeviceSelected(state, "nano-x")).toBe(state);
  });

  it("returns the same state when the device is already active", () => {
    const state = connect(atom);

    expect(onActiveDeviceSelected(state, "atom")).toBe(state);
  });
});
