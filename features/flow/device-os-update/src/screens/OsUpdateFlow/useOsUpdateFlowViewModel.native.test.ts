// oxlint-disable typescript/consistent-type-assertions
import {
  DeviceModelId,
  type ConnectedDevice,
  type DeviceManagementKit,
} from "@ledgerhq/device-management-kit";
import { setHasBackup, setOsUpdates, type OsUpdate } from "@domain/entity-device-os-update";
import { OsUpdateFlowMode } from "../../types/OsUpdateFlowMode";
import type { OsUpdateDevice } from "../../types/OsUpdateDevice";
import type { OsUpdateOnboarding } from "../../types/OsUpdateOnboarding";
import { act, createFakePorts, renderHook } from "../../__tests__/render";
import { useOsUpdateFlowViewModel } from "./useOsUpdateFlowViewModel";

const device: OsUpdateDevice = {
  id: "id",
  name: null,
  modelId: DeviceModelId.FLEX,
  wired: false,
};
const connectedDevice = { sessionId: "session", type: "BLE" } as ConnectedDevice;
const osUpdate = {
  finalFirmware: { name: "1.8.0-il3", version: "1.8.0" },
  osuFirmware: { notes: "notes" },
} as OsUpdate;

function setup({
  osUpdates = [osUpdate],
  hasBackup = false,
  mode,
  onboarding,
  sessions = [connectedDevice],
}: {
  osUpdates?: OsUpdate[];
  hasBackup?: boolean;
  mode?: OsUpdateFlowMode;
  onboarding?: OsUpdateOnboarding;
  sessions?: ConnectedDevice[];
} = {}) {
  const onClose = jest.fn();
  const onCompleted = jest.fn();
  const onReconnect = jest.fn();
  const listConnectedDevices = jest.fn(() => sessions);
  const getConnectedDevice = jest.fn(({ sessionId }: { sessionId: string }) =>
    sessions.find(session => session.sessionId === sessionId),
  );
  const ports = createFakePorts({
    dmk: { listConnectedDevices, getConnectedDevice } as unknown as DeviceManagementKit,
  });
  const hook = renderHook(
    () => useOsUpdateFlowViewModel({ device, mode, onboarding, onClose, onCompleted, onReconnect }),
    {
      ports,
      deviceOsUpdate: { osUpdates, hasBackup },
    },
  );
  return { ...hook, onClose, onCompleted, onReconnect, ports };
}

describe("useOsUpdateFlowViewModel", () => {
  describe("onboarding", () => {
    const otherDevice = { ...connectedDevice, sessionId: "other" };

    it.each(["beforeSetup", "afterSetup"] as const)(
      "should use only the requested session during %s",
      phase => {
        const { result, ports } = setup({
          onboarding: { sessionId: connectedDevice.sessionId, phase },
          sessions: [connectedDevice, otherDevice],
        });
        act(() => result.current.onConfirmStart());

        expect(result.current.orchestratorRun?.connectedDevice).toBe(connectedDevice);
        expect(result.current.orchestratorRun?.backupStorage).toBe(ports.backupStorage);
        expect(ports.dmk.listConnectedDevices).not.toHaveBeenCalled();
      },
    );

    it("should report completion before Finish without clearing another attempt's updates", () => {
      const { result, store, onCompleted, onReconnect } = setup({
        onboarding: { sessionId: connectedDevice.sessionId, phase: "afterSetup" },
      });
      act(() => result.current.onConfirmStart());
      const nextPath = [osUpdate];
      act(() => {
        store.dispatch(setOsUpdates(nextPath));
        store.dispatch(setHasBackup(true));
        result.current.orchestratorRun?.onCompleted();
      });

      expect(onCompleted).toHaveBeenCalledTimes(1);
      expect(store.getState().deviceOsUpdate.osUpdates).toBe(nextPath);
      expect(store.getState().deviceOsUpdate.hasBackup).toBe(true);
      expect(onReconnect).not.toHaveBeenCalled();
    });

    it("should reconnect without starting when the requested session is missing", () => {
      const { result, onReconnect } = setup({
        onboarding: { sessionId: "missing", phase: "afterSetup" },
      });

      expect(onReconnect).toHaveBeenCalledWith(device);
      expect(result.current.orchestratorRun).toBeNull();
      expect(result.current.analytics).toBeNull();
    });

    it("should not start another session when the device disconnects on What's new", () => {
      const sessions = [connectedDevice, otherDevice];
      const { result, onReconnect } = setup({
        onboarding: { sessionId: connectedDevice.sessionId, phase: "beforeSetup" },
        sessions,
      });
      sessions.shift();
      act(() => result.current.onConfirmStart());

      expect(onReconnect).toHaveBeenCalledWith(device);
      expect(result.current.orchestratorRun).toBeNull();
    });
  });

  it("shows the What's new of the last update, then starts the orchestrator on confirmation", () => {
    const { result, ports, onReconnect } = setup();

    expect(result.current.whatsNew).toEqual({
      name: "1.8.0-il3",
      version: "1.8.0",
      notes: "notes",
    });
    expect(result.current.orchestratorRun).toBeNull();

    act(() => result.current.onConfirmStart());

    expect(result.current.orchestratorRun).toMatchObject({
      dmk: ports.dmk,
      connectedDevice,
      osUpdates: [osUpdate],
      backupStorage: ports.backupStorage,
      onStop: expect.any(Function),
    });
    expect(onReconnect).not.toHaveBeenCalled();
  });

  it("keeps the screen awake once the update is started", () => {
    const { result, ports } = setup();

    expect(ports.keepScreenAwake).not.toHaveBeenCalled();
    act(() => result.current.onConfirmStart());

    expect(ports.keepScreenAwake).toHaveBeenCalledTimes(1);
  });

  it("opens the OS release notes of the device model", () => {
    const { result, ports } = setup();

    act(() => result.current.onOpenReleaseNotes());

    expect(ports.openUrl).toHaveBeenCalledWith(
      "https://support.ledger.com/article/Ledger-Flex-OS-release",
    );
  });

  it.each([undefined, { sessionId: connectedDevice.sessionId, phase: "afterSetup" } as const])(
    "should clear its own updates and backup on completion and keep the run going (onboarding=%o)",
    onboarding => {
      const { result, store } = setup({ hasBackup: true, onboarding });
      act(() => result.current.onConfirmStart());

      act(() => result.current.orchestratorRun?.onCompleted());

      expect(store.getState().deviceOsUpdate.osUpdates).toEqual([]);
      expect(store.getState().deviceOsUpdate.hasBackup).toBe(false);
      expect(result.current.orchestratorRun).not.toBeNull();
    },
  );

  it("only leaves the flow when the What's new is closed", () => {
    const { result, onClose, onReconnect } = setup();

    act(() => result.current.onClose());

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onReconnect).not.toHaveBeenCalled();
  });

  it("reconnects the device through My Ledger when the flow is stopped", () => {
    const { result, onReconnect } = setup();
    act(() => result.current.onConfirmStart());

    act(() => result.current.orchestratorRun?.onStop());

    expect(onReconnect).toHaveBeenCalledWith(device);
  });

  it.each([
    ["there is no update", { osUpdates: [] }],
    ["no session is open on the connection of the device", { sessions: [] }],
    [
      "the session is open on another connection",
      { sessions: [{ ...connectedDevice, type: "USB" } as ConnectedDevice] },
    ],
  ])("goes back to My Ledger when %s", (_label, options) => {
    const { onReconnect } = setup(options);

    expect(onReconnect).toHaveBeenCalledWith(device);
  });

  it("sends the Ledger Wallet model id and the last seen OS version in analytics", () => {
    const { result } = setup();

    expect(result.current.analytics).toMatchObject({
      analyticsModelId: "europa",
      wired: false,
      updateCount: 1,
      osVersionTo: "1.8.0",
    });
  });

  describe("bootloader repair", () => {
    it("starts the orchestrator right away with no update, without What's new", () => {
      const { result, onReconnect } = setup({ mode: OsUpdateFlowMode.BOOTLOADER_REPAIR });

      expect(result.current.whatsNew).toBeNull();
      expect(result.current.orchestratorRun).toMatchObject({ connectedDevice, osUpdates: [] });
      expect(onReconnect).not.toHaveBeenCalled();
    });

    it("leaves My Ledger with no device selected when stopped", () => {
      const { result, onReconnect } = setup({
        mode: OsUpdateFlowMode.BOOTLOADER_REPAIR,
        osUpdates: [],
      });

      act(() => result.current.orchestratorRun?.onStop());

      expect(onReconnect).toHaveBeenCalledWith(undefined);
    });
  });

  describe("restore backup", () => {
    it("starts the orchestrator right away with no update, without What's new", () => {
      const { result, onReconnect } = setup({
        mode: OsUpdateFlowMode.RESTORE_BACKUP,
        osUpdates: [],
      });

      expect(result.current.whatsNew).toBeNull();
      expect(result.current.orchestratorRun).toMatchObject({ connectedDevice, osUpdates: [] });
      expect(onReconnect).not.toHaveBeenCalled();
    });

    it("goes back to My Ledger with the device, so the backup is checked again", () => {
      const { result, onReconnect } = setup({
        mode: OsUpdateFlowMode.RESTORE_BACKUP,
        osUpdates: [],
      });

      act(() => result.current.orchestratorRun?.onStop());

      expect(onReconnect).toHaveBeenCalledWith(device);
    });
  });
});
