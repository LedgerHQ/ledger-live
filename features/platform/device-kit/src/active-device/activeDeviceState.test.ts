// oxlint-disable typescript/consistent-type-assertions
import type { ConnectedDevice } from "@ledgerhq/device-management-kit";
import {
  INITIAL_ACTIVE_DEVICE_STATE,
  onActiveDeviceSelected,
  onConnectedDevicesChanged,
} from "./activeDeviceState";

const aDevice = (name: string) =>
  ({ sessionId: name, id: `${name}-id`, transport: "RN_BLE" }) as ConnectedDevice;
const atom = aDevice("atom");
const nanoX = aDevice("nano-x");
const stax = aDevice("stax");

const NOW = 1_000;

const connect = (...devices: ConnectedDevice[]) =>
  onConnectedDevicesChanged(INITIAL_ACTIVE_DEVICE_STATE, devices, 0);

describe("onConnectedDevicesChanged", () => {
  it("makes the first connected device active", () => {
    expect(connect(atom).activeSessionId).toBe("atom");
  });

  it("keeps the active device when another device connects, and keeps the other sessions", () => {
    const state = onConnectedDevicesChanged(connect(atom), [atom, nanoX], NOW);

    expect(state.activeSessionId).toBe("atom");
    expect(state.connectedDevices).toEqual([atom, nanoX]);
  });

  it("does not make another device active when the active device dropped", () => {
    const dropped = onConnectedDevicesChanged(connect(atom, nanoX), [atom], NOW);

    const state = onConnectedDevicesChanged(dropped, [atom, stax], NOW);

    expect(state.activeSessionId).toBeNull();
    expect(state.activeDevice).toBe(nanoX);
  });

  it("keeps the active device when another session closes", () => {
    const state = onConnectedDevicesChanged(
      onActiveDeviceSelected(connect(atom, nanoX), "atom"),
      [atom],
      NOW,
    );

    expect(state.activeSessionId).toBe("atom");
  });

  it("keeps the dropped device active while other sessions stay open", () => {
    const state = onConnectedDevicesChanged(connect(atom, stax, nanoX), [atom, stax], NOW);

    expect(state.activeSessionId).toBeNull();
    expect(state.activeDevice).toBe(nanoX);
    expect(state.disconnectedAt).toBe(NOW);
  });

  it("keeps when the active device disconnected while other sessions change", () => {
    const dropped = onConnectedDevicesChanged(connect(atom, nanoX), [atom], NOW);

    const state = onConnectedDevicesChanged(dropped, [], NOW + 60_000);

    expect(state.activeDevice).toBe(nanoX);
    expect(state.disconnectedAt).toBe(NOW);
  });

  it("makes the device active again when it reconnects", () => {
    const dropped = onConnectedDevicesChanged(connect(atom, nanoX), [atom], NOW);
    const reconnectedNanoX = { ...nanoX, sessionId: "nano-x-2" };

    const state = onConnectedDevicesChanged(dropped, [atom, reconnectedNanoX], NOW);

    expect(state.activeSessionId).toBe("nano-x-2");
    expect(state.disconnectedAt).toBeNull();
  });
});

describe("onActiveDeviceSelected", () => {
  it("makes a connected device active", () => {
    const state = onActiveDeviceSelected(connect(atom, nanoX), "atom");

    expect(state.activeSessionId).toBe("atom");
    expect(state.activeDevice).toBe(atom);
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
