import { DeviceModelId } from "@ledgerhq/types-devices";
import { act, renderHook } from "@tests/test-renderer";
import { State } from "~/reducers/types";
import { useDeviceSimulationToolViewModel } from "./useDeviceSimulationToolViewModel";

const emptyKnownDeviceModelIds = {
  blue: false,
  nanoS: false,
  nanoSP: false,
  nanoX: false,
  stax: false,
  europa: false,
  apex: false,
};

const withSettings =
  (settings: Partial<State["settings"]>) =>
  (state: State): State => ({
    ...state,
    settings: {
      ...state.settings,
      ...settings,
    },
  });

describe("useDeviceSimulationToolViewModel", () => {
  it("should expose empty device history by default", () => {
    const { result } = renderHook(() => useDeviceSimulationToolViewModel(), {
      overrideInitialState: withSettings({
        knownDeviceModelIds: emptyKnownDeviceModelIds,
      }),
    });

    expect(result.current.currentHistory).toBe("Active QA devices: none");
    expect(result.current.isResetEnabled).toBe(false);
  });

  it("should add a device model when toggled on", () => {
    const { result, store } = renderHook(() => useDeviceSimulationToolViewModel(), {
      overrideInitialState: withSettings({
        knownDeviceModelIds: emptyKnownDeviceModelIds,
      }),
    });

    act(() => {
      result.current.toggleDevice(DeviceModelId.nanoS, true);
    });

    expect(store.getState().settings.knownDeviceModelIds.nanoS).toBe(true);
    expect(result.current.devices.find(device => device.id === DeviceModelId.nanoS)?.isSeen).toBe(
      true,
    );
    expect(result.current.currentHistory).toBe("Active QA devices: Nano S");
    expect(result.current.isResetEnabled).toBe(true);
  });

  it("should remove a device model when toggled off", () => {
    const { result, store } = renderHook(() => useDeviceSimulationToolViewModel(), {
      overrideInitialState: withSettings({
        knownDeviceModelIds: {
          ...emptyKnownDeviceModelIds,
          nanoS: true,
          nanoX: true,
        },
      }),
    });

    act(() => {
      result.current.toggleDevice(DeviceModelId.nanoS, false);
    });

    expect(store.getState().settings.knownDeviceModelIds.nanoS).toBe(false);
    expect(store.getState().settings.knownDeviceModelIds.nanoX).toBe(true);
    expect(result.current.currentHistory).toBe("Active QA devices: Nano X");
  });

  it("should clear QA device history on reset", () => {
    const { result, store } = renderHook(() => useDeviceSimulationToolViewModel(), {
      overrideInitialState: withSettings({
        knownDeviceModelIds: {
          ...emptyKnownDeviceModelIds,
          nanoS: true,
          stax: true,
        },
      }),
    });

    act(() => {
      result.current.resetDevices();
    });

    expect(store.getState().settings.knownDeviceModelIds).toMatchObject({
      nanoS: false,
      nanoSP: false,
      nanoX: false,
      stax: false,
      europa: false,
      apex: false,
    });
    expect(result.current.currentHistory).toBe("Active QA devices: none");
    expect(result.current.isResetEnabled).toBe(false);
  });
});
