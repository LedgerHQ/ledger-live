// oxlint-disable typescript/consistent-type-assertions
import { act } from "@testing-library/react";
import { useNavigate } from "react-router";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  clearOsUpdates,
  selectOsUpdates,
  setOsUpdates,
  type OsUpdate,
} from "@domain/entity-device-os-update";
import { renderHook } from "tests/testSetup";
import { addDevice, removeDevice } from "~/renderer/actions/devices";
import { useClearOsUpdatesOnDeviceChange } from "./useClearOsUpdatesOnDeviceChange";

const stax: Device = { deviceId: "stax", modelId: DeviceModelId.stax, wired: true };
const rebootedStax: Device = { ...stax, deviceId: "stax-after-reboot" };
const nanoX: Device = { deviceId: "nano-x", modelId: DeviceModelId.nanoX, wired: true };
const osUpdate = { finalFirmware: { name: "1.8.0", version: "1.8.0" } } as OsUpdate;
const nanoXOsUpdate = { finalFirmware: { name: "2.4.0", version: "2.4.0" } } as OsUpdate;

function setup(devices: Device[], initialRoute = "/") {
  const { store, result } = renderHook(
    () => {
      useClearOsUpdatesOnDeviceChange();
      return useNavigate();
    },
    {
      initialRoute,
      initialState: {
        devices: { currentDevice: devices.at(-1) ?? null, devices },
        deviceOsUpdate: { osUpdates: [osUpdate], hasBackup: false },
      },
    },
  );
  const osUpdates = () => selectOsUpdates(store.getState());
  const leaveMyLedger = () =>
    act(() => {
      result.current("/");
    });
  const swapInMyLedger = () => {
    act(() => {
      store.dispatch(removeDevice(stax));
    });
    act(() => {
      store.dispatch(addDevice(nanoX));
    });
  };
  return { store, osUpdates, leaveMyLedger, swapInMyLedger };
}

describe("useClearOsUpdatesOnDeviceChange", () => {
  it("keeps the OS updates while the same device stays connected", () => {
    const { store, osUpdates } = setup([stax]);

    act(() => {
      store.dispatch(setOsUpdates([osUpdate, osUpdate]));
    });

    expect(osUpdates()).toHaveLength(2);
  });

  it("keeps the OS updates when the device disconnects", () => {
    const { store, osUpdates } = setup([stax]);

    act(() => {
      store.dispatch(removeDevice(stax));
    });

    expect(osUpdates()).toEqual([osUpdate]);
  });

  it("keeps the OS updates when the same device reconnects", () => {
    const { store, osUpdates } = setup([stax]);

    act(() => {
      store.dispatch(removeDevice(stax));
    });
    act(() => {
      store.dispatch(addDevice(stax));
    });

    expect(osUpdates()).toEqual([osUpdate]);
  });

  it("clears the OS updates when another device connects after a disconnection", () => {
    const { store, osUpdates } = setup([stax]);

    act(() => {
      store.dispatch(removeDevice(stax));
    });
    act(() => {
      store.dispatch(addDevice(nanoX));
    });

    expect(osUpdates()).toEqual([]);
  });

  it("clears the OS updates when another device becomes the current one", () => {
    const { store, osUpdates } = setup([stax]);

    act(() => {
      store.dispatch(addDevice(nanoX));
    });

    expect(osUpdates()).toEqual([]);
  });

  it("clears the OS updates when a device connects after the previous one left", () => {
    const { store, osUpdates } = setup([]);

    act(() => {
      store.dispatch(addDevice(nanoX));
    });

    expect(osUpdates()).toEqual([]);
  });

  it("keeps the OS updates in My Ledger while the device reboots during an update", () => {
    const { store, osUpdates } = setup([stax], "/manager");

    act(() => {
      store.dispatch(removeDevice(stax));
    });
    act(() => {
      store.dispatch(addDevice(rebootedStax));
    });

    expect(osUpdates()).toEqual([osUpdate]);
  });

  it("clears the OS updates of the previous device when My Ledger is left before resolving the new one", () => {
    const { osUpdates, leaveMyLedger, swapInMyLedger } = setup([stax], "/manager");

    swapInMyLedger();
    expect(osUpdates()).toEqual([osUpdate]);
    leaveMyLedger();

    expect(osUpdates()).toEqual([]);
  });

  it("keeps the OS updates resolved for the new device in My Ledger once it is left", () => {
    const { store, osUpdates, leaveMyLedger, swapInMyLedger } = setup([stax], "/manager");

    swapInMyLedger();
    act(() => {
      store.dispatch(setOsUpdates([nanoXOsUpdate]));
    });
    leaveMyLedger();

    expect(osUpdates()).toEqual([nanoXOsUpdate]);
  });

  it("keeps the OS updates resolved again after an update, once My Ledger is left", () => {
    const { store, osUpdates, leaveMyLedger } = setup([stax], "/manager");

    act(() => {
      store.dispatch(removeDevice(stax));
    });
    act(() => {
      store.dispatch(addDevice(rebootedStax));
    });
    act(() => {
      store.dispatch(clearOsUpdates());
    });
    act(() => {
      store.dispatch(setOsUpdates([nanoXOsUpdate]));
    });
    leaveMyLedger();

    expect(osUpdates()).toEqual([nanoXOsUpdate]);
  });
});
