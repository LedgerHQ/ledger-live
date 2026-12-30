/**
 * @jest-environment jsdom
 */
// oxlint-disable typescript/consistent-type-assertions
import React from "react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { act, renderHook, waitFor } from "@testing-library/react";
import { DeviceModelId, type DeviceManagementKit } from "@ledgerhq/device-management-kit";
import deviceOsUpdate, { setOsUpdates } from "@domain/entity-device-os-update";
import { mockOsUpdate } from "@domain/entity-device-os-update/schema.mock";
import { executeResolveOsUpdatePath } from "../use-cases/ResolveOsUpdatesUseCase/executeResolveOsUpdatePath";
import { ResolveOsUpdatesUseCase } from "../use-cases/ResolveOsUpdatesUseCase/ResolveOsUpdatesUseCase";
import type { DeviceBackupStorage } from "../types/DeviceBackupStorage";
import {
  useResolveOsUpdates,
  useResolveOsUpdatesForSession,
  type UseResolveOsUpdatesParams,
} from "./useResolveOsUpdates";

jest.mock("../use-cases/ResolveOsUpdatesUseCase/executeResolveOsUpdatePath");

const mockExecute = jest.fn();
const listConnectedDevices = jest.fn();
const dmk = { listConnectedDevices } as unknown as DeviceManagementKit;
const backupStorage: DeviceBackupStorage = {
  getBackup: jest.fn(),
  saveBackup: jest.fn(),
  removeBackup: jest.fn(),
};
const osUpdate = mockOsUpdate();
const usbSession = { sessionId: "session-1", type: "USB" };

function deferNextResolution() {
  let finish: () => void;
  const pending = new Promise<void>(resolve => {
    finish = resolve;
  });
  mockExecute.mockReturnValueOnce(pending.then(() => [osUpdate]));
  return () => finish();
}

function render(params: Partial<UseResolveOsUpdatesParams> = {}) {
  const store = configureStore({ reducer: { deviceOsUpdate } });
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(Provider, { store } as React.ComponentProps<typeof Provider>, children);
  const hook = renderHook(
    () =>
      useResolveOsUpdates({
        enabled: true,
        ready: true,
        dmk,
        backupStorage,
        device: { modelId: DeviceModelId.STAX, wired: true },
        deviceInfo: { version: "1.5.0", isBootloader: false },
        ...params,
      }),
    { wrapper },
  );
  return { ...hook, store };
}

describe("useResolveOsUpdates", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(executeResolveOsUpdatePath).mockImplementation(mockExecute);
    listConnectedDevices.mockReturnValue([usbSession]);
    mockExecute.mockResolvedValue([osUpdate]);
    jest.mocked(backupStorage.getBackup).mockResolvedValue(undefined);
  });

  it("stores the resolved updates and stops resolving", async () => {
    const { result, store } = render();

    expect(result.current).toBe(true);
    await waitFor(() => expect(result.current).toBe(false));

    expect(mockExecute).toHaveBeenCalledWith({ dmk, sessionId: "session-1" });
    expect(store.getState().deviceOsUpdate.osUpdates).toEqual([osUpdate]);
  });

  it("should request a fresh path when retrying the same session", async () => {
    const { result, rerender } = renderHook(
      (enabled: boolean) =>
        useResolveOsUpdatesForSession({ enabled, dmk, sessionId: "ble", unlockTimeout: 5000 }),
      { initialProps: true },
    );
    await waitFor(() =>
      expect(result.current).toEqual({ osUpdates: [osUpdate], unlockRequired: false }),
    );

    rerender(false);
    mockExecute.mockResolvedValueOnce([]);
    rerender(true);

    expect(result.current.osUpdates).toBeNull();
    await waitFor(() => expect(result.current.osUpdates).toEqual([]));
    expect(listConnectedDevices).not.toHaveBeenCalled();
    expect(mockExecute).toHaveBeenCalledTimes(2);
  });

  it("should cancel the unlock prompt and ignore late results when switching sessions", async () => {
    const finish = deferNextResolution();
    const { result, rerender } = renderHook(
      (sessionId: string) =>
        useResolveOsUpdatesForSession({ enabled: true, dmk, sessionId, unlockTimeout: 5000 }),
      { initialProps: "first" },
    );
    const [first] = jest.mocked(executeResolveOsUpdatePath).mock.calls[0];
    expect(first).toMatchObject({ sessionId: "first", unlockTimeout: 5000 });
    act(() => first.onUnlockRequiredChange?.(true));
    expect(result.current).toEqual({ osUpdates: null, unlockRequired: true });

    mockExecute.mockResolvedValueOnce([]);
    rerender("second");
    expect(first.signal?.aborted).toBe(true);
    expect(result.current.unlockRequired).toBe(false);
    await waitFor(() => expect(result.current.osUpdates).toEqual([]));
    await act(async () => finish());
    expect(result.current.osUpdates).toEqual([]);
  });

  it("looks the session up on the connection of the device", async () => {
    listConnectedDevices.mockReturnValue([usbSession, { sessionId: "session-2", type: "BLE" }]);
    const { result } = render({ device: { modelId: DeviceModelId.STAX, wired: false } });

    await waitFor(() => expect(result.current).toBe(false));

    expect(mockExecute).toHaveBeenCalledWith({ dmk, sessionId: "session-2" });
  });

  it("does nothing while the device is not ready", () => {
    const { result, store } = render({ ready: false });

    expect(result.current).toBe(false);
    expect(mockExecute).not.toHaveBeenCalled();
    expect(store.getState().deviceOsUpdate.osUpdates).toEqual([]);
  });

  it("does nothing when the feature is disabled", () => {
    const { result } = render({ enabled: false });

    expect(result.current).toBe(false);
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("stores no update when the resolve fails", async () => {
    mockExecute.mockRejectedValue(new Error("device locked"));
    const { result, store } = render();

    await waitFor(() => expect(result.current).toBe(false));

    expect(store.getState().deviceOsUpdate.osUpdates).toEqual([]);
  });

  it("settles with no update when the lookup of the connected device throws", async () => {
    listConnectedDevices.mockImplementation(() => {
      throw new Error("unexpected");
    });
    const { result, store } = render();

    await waitFor(() => expect(result.current).toBe(false));

    expect(mockExecute).not.toHaveBeenCalled();
    expect(store.getState().deviceOsUpdate.osUpdates).toEqual([]);
  });

  it("stores no update when no session is open on the connection", async () => {
    listConnectedDevices.mockReturnValue([]);
    const { result, store } = render();

    await waitFor(() => expect(result.current).toBe(false));

    expect(mockExecute).not.toHaveBeenCalled();
    expect(store.getState().deviceOsUpdate.osUpdates).toEqual([]);
  });

  it("skips the resolve for a device in bootloader mode", async () => {
    const { result, store } = render({ deviceInfo: { version: "1.5.0", isBootloader: true } });

    await waitFor(() => expect(result.current).toBe(false));

    expect(mockExecute).not.toHaveBeenCalled();
    expect(store.getState().deviceOsUpdate.osUpdates).toEqual([]);
  });

  it("still resolves the update for a version its transport cannot update, so the app can say so", async () => {
    const { result, store } = render({ deviceInfo: { version: "0.9.0", isBootloader: false } });

    await waitFor(() => expect(result.current).toBe(false));

    expect(mockExecute).toHaveBeenCalledTimes(1);
    expect(store.getState().deviceOsUpdate.osUpdates).toEqual([osUpdate]);
  });

  describe("backup", () => {
    const backup = {
      languageId: 0,
      installedApps: [{ appName: "Bitcoin", data: undefined }],
      clsHexImage: undefined,
      createdAt: new Date(),
    };

    it("should preserve the current updates and backup flag when My Ledger unmounts before resolution", async () => {
      const finish = deferNextResolution();
      jest.mocked(backupStorage.getBackup).mockResolvedValue(backup);
      const { store, unmount } = render();
      expect(mockExecute).toHaveBeenCalledTimes(1);
      unmount();

      const currentPath = [mockOsUpdate({ shouldFlashMcu: true })];
      store.dispatch(setOsUpdates(currentPath));
      await act(async () => finish());

      expect(store.getState().deviceOsUpdate).toEqual({ osUpdates: currentPath, hasBackup: false });
    });

    it("stores that a backup of the device model is waiting to be restored", async () => {
      mockExecute.mockResolvedValue([]);
      jest.mocked(backupStorage.getBackup).mockResolvedValue(backup);
      const { result, store } = render();

      await waitFor(() => expect(result.current).toBe(false));

      expect(backupStorage.getBackup).toHaveBeenCalledWith(DeviceModelId.STAX);
      expect(store.getState().deviceOsUpdate.hasBackup).toBe(true);
    });

    it("ignores a backup with nothing to restore", async () => {
      jest.mocked(backupStorage.getBackup).mockResolvedValue({ ...backup, installedApps: [] });
      const { result, store } = render();

      await waitFor(() => expect(result.current).toBe(false));

      expect(store.getState().deviceOsUpdate.hasBackup).toBe(false);
    });

    it("still looks for the backup when the OS update path cannot be resolved", async () => {
      jest.mocked(backupStorage.getBackup).mockResolvedValue(backup);
      const { result, store } = render({ deviceInfo: { version: "1.5.0", isBootloader: true } });

      await waitFor(() => expect(result.current).toBe(false));

      expect(store.getState().deviceOsUpdate.hasBackup).toBe(true);
    });

    it("stores no backup when the storage fails", async () => {
      jest.mocked(backupStorage.getBackup).mockRejectedValue(new Error("storage"));
      const { result, store } = render();

      await waitFor(() => expect(result.current).toBe(false));

      expect(store.getState().deviceOsUpdate.hasBackup).toBe(false);
    });
  });

  it("stops resolving without storing anything when the resolution fails", async () => {
    const execute = jest
      .spyOn(ResolveOsUpdatesUseCase.prototype, "execute")
      .mockRejectedValue(new Error("unexpected"));
    const { result, store } = render();

    await waitFor(() => expect(result.current).toBe(false));

    expect(store.getState().deviceOsUpdate.osUpdates).toEqual([]);
    execute.mockRestore();
  });
});
