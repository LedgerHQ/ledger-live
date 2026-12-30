import { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { clearOsUpdates, setOsUpdates } from "@domain/entity-device-os-update";
import { mockDeviceBackup, mockOsUpdate } from "@domain/entity-device-os-update/schema.mock";
import { act, renderHook } from "tests/testSetup";
import { deviceBackupStorage } from "../../storage/deviceBackupStorage";
import { useOnboardingOsUpdateViewModel } from "./useOnboardingOsUpdateViewModel";

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => ({ listConnectedDevices: jest.fn() }),
}));

const device = {
  deviceId: "device-id",
  deviceName: "My Flex",
  modelId: DeviceModelId.europa,
  wired: true,
};
const osUpdate = { version: "1.5.0" } as never;

function setup(osUpdates: never[]) {
  const onLeave = jest.fn();
  const hook = renderHook(() => useOnboardingOsUpdateViewModel({ device, onLeave }));
  act(() => {
    hook.store.dispatch(setOsUpdates(osUpdates));
  });
  return { ...hook, onLeave };
}

describe("useOnboardingOsUpdateViewModel", () => {
  it("should isolate an unseeded Ledger's language from another Ledger's saved apps", async () => {
    const model = DmkDeviceModelId.FLEX;
    const savedApps = mockDeviceBackup();
    const language = mockDeviceBackup({ languageId: 2, installedApps: [] });
    await deviceBackupStorage.saveBackup(model, savedApps);
    try {
      const { result } = renderHook(() =>
        useOnboardingOsUpdateViewModel({
          device,
          onboarding: {
            sessionId: "new-ledger",
            phase: "beforeSetup",
            osUpdates: [mockOsUpdate()],
          },
          onLeave: jest.fn(),
        }),
      );
      const storage = result.current.ports.backupStorage;
      expect(await storage.getBackup(model)).toBeUndefined();
      await storage.saveBackup(model, language);
      expect(await storage.getBackup(model)).toEqual(language);
      await storage.removeBackup(model);
      expect(await deviceBackupStorage.getBackup(model)).toEqual(savedApps);
    } finally {
      await deviceBackupStorage.removeBackup(model);
    }
  });

  it("gives the flow the DMK side of the device", () => {
    const { result } = setup([]);

    expect(result.current.device).toEqual({
      id: "device-id",
      name: "My Flex",
      modelId: DmkDeviceModelId.FLEX,
      wired: true,
    });
  });

  it("leaves as not completed when the flow is closed", () => {
    const { result, onLeave } = setup([]);

    act(() => result.current.onClose());

    expect(onLeave).toHaveBeenCalledWith(false);
  });

  it("leaves as not completed when the reconnection happens with the updates still resolved", () => {
    const onLeave = jest.fn();
    const hook = renderHook(() => useOnboardingOsUpdateViewModel({ device, onLeave }), {
      initialState: { deviceOsUpdate: { osUpdates: [osUpdate], hasBackup: false } },
    });

    act(() => hook.result.current.onReconnect());

    expect(onLeave).toHaveBeenCalledWith(false);
  });

  it("leaves as completed when the flow cleared the updates that were resolved at mount", () => {
    const onLeave = jest.fn();
    const hook = renderHook(() => useOnboardingOsUpdateViewModel({ device, onLeave }), {
      initialState: { deviceOsUpdate: { osUpdates: [osUpdate], hasBackup: false } },
    });

    act(() => {
      hook.store.dispatch(clearOsUpdates());
    });
    act(() => hook.result.current.onReconnect());

    expect(onLeave).toHaveBeenCalledWith(true);
  });

  it("leaves as not completed when the reconnection happens without any update resolved at mount", () => {
    const { result, onLeave } = setup([]);

    act(() => result.current.onReconnect());

    expect(onLeave).toHaveBeenCalledWith(false);
  });

  it("tells the caller the flow is gone when it unmounts without leaving", () => {
    const onDismiss = jest.fn();
    const hook = renderHook(() =>
      useOnboardingOsUpdateViewModel({ device, onLeave: jest.fn(), onDismiss }),
    );

    expect(onDismiss).not.toHaveBeenCalled();
    hook.unmount();

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
