import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";
import { act, renderHook } from "tests/testSetup";
import {
  useFirmwareUpdateWithAppsRestore,
  type FirmwareUpdateRequest,
} from "./useFirmwareUpdateWithAppsRestore";

const mockSetDrawer = jest.fn();
const mockManagerHook = jest.fn();
const mockAppHook = jest.fn();
const mockWillUninstallApps = jest.fn();

jest.mock("~/renderer/drawers/Provider", () => ({
  setDrawer: (...args: unknown[]) => mockSetDrawer(...args),
}));

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  __esModule: true,
  default: () => ({ useHook: (...args: unknown[]) => mockAppHook(...args) }),
  useConnectManagerAction: () => ({ useHook: (...args: unknown[]) => mockManagerHook(...args) }),
}));

jest.mock("~/renderer/modals/UpdateFirmwareModal", () => ({
  __esModule: true,
  default: "UpdateFirmwareModal",
}));

jest.mock("~/renderer/screens/manager/FirmwareUpdate", () => ({
  initialStepId: () => "idCheck",
}));

jest.mock("@ledgerhq/live-common/manager/index", () => ({
  __esModule: true,
  default: {
    firmwareUpdateWillUninstallApps: (...args: unknown[]) => mockWillUninstallApps(...args),
    firmwareUpdateNeedsLegacyBlueResetInstructions: () => false,
  },
}));

type DrawerProps = {
  withAppsToReinstall: boolean;
  installed: readonly { name: string }[];
  onDrawerClose: () => void;
  onRequestClose: () => void;
  setFirmwareUpdateCompleted: (completed: boolean) => void;
};

const device: Device = { deviceId: "device-1", modelId: DeviceModelId.stax, wired: true };
const mockConnect = jest.fn();
const onboardedInfo = { onboarded: true, isRecoveryMode: false } as DeviceInfo;
const update: FirmwareUpdateRequest = {
  deviceInfo: onboardedInfo,
  firmwareUpdateContext: {} as FirmwareUpdateContext,
};

const idleManagerState = {
  allowManagerRequested: false,
  allowManagerGranted: false,
  isLocked: false,
  onRetry: jest.fn(),
  result: null,
  error: null,
};

const idleAppState = {
  opened: false,
  error: null,
  listedApps: false,
  skippedAppOps: [],
  installQueue: undefined,
  currentAppOp: undefined,
  requiresAppInstallation: undefined,
  isLocked: false,
  onRetry: jest.fn(),
  allowManagerRequested: false,
  allowManagerGranted: false,
};

let managerState: Record<string, unknown>;
let appState: Record<string, unknown>;

function installedApps(...names: string[]) {
  return { installed: names.map(name => ({ name, version: "1.0.0" })) };
}

function renderUpdate(initialDevice: Device | null = device) {
  const onReturn = jest.fn();
  const hook = renderHook(() =>
    useFirmwareUpdateWithAppsRestore({ device: initialDevice, connect: mockConnect }),
  );
  return { ...hook, onReturn };
}

function drawerProps(): DrawerProps {
  const call = mockSetDrawer.mock.calls.find(([component]) => component !== undefined);
  return call?.[1];
}

// The drawer of the latest `setDrawer` call that opens one, not the first one.
function latestDrawerProps(): DrawerProps {
  const opened = mockSetDrawer.mock.calls.filter(([component]) => component !== undefined);
  return opened[opened.length - 1]?.[1];
}

function listAppsThenCompleteUpdate(
  hook: ReturnType<typeof renderUpdate>,
  installed: string[],
  update_: FirmwareUpdateRequest = update,
) {
  act(() => hook.result.current.openFirmwareUpdate(update_, hook.onReturn));
  managerState = { ...idleManagerState, result: installedApps(...installed) };
  hook.rerender();
  act(() => {
    drawerProps().setFirmwareUpdateCompleted(true);
    drawerProps().onDrawerClose();
  });
}

describe("useFirmwareUpdateWithAppsRestore", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    managerState = { ...idleManagerState };
    appState = { ...idleAppState };
    mockManagerHook.mockImplementation(() => managerState);
    mockAppHook.mockImplementation(() => appState);
    mockWillUninstallApps.mockReturnValue(true);
  });

  it("should list the installed apps before it opens the update", () => {
    const hook = renderUpdate();

    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));

    expect(hook.result.current.phase).toBe("listing");
    expect(mockSetDrawer).not.toHaveBeenCalled();
    expect(mockManagerHook).toHaveBeenLastCalledWith(device, {});
  });

  it("should open the update with the installed apps once they are listed", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));

    managerState = { ...idleManagerState, result: installedApps("Bitcoin", "Ethereum") };
    hook.rerender();

    expect(hook.result.current.phase).toBe("updating");
    expect(drawerProps()).toMatchObject({
      withAppsToReinstall: true,
      installed: [{ name: "Bitcoin" }, { name: "Ethereum" }],
    });
  });

  it("should expose the allow manager state while the apps are listed", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));

    managerState = { ...idleManagerState, allowManagerRequested: true };
    hook.rerender();

    expect(hook.result.current.isAllowManagerOpen).toBe(true);
  });

  it("should go straight back with the result when no app is installed", () => {
    const hook = renderUpdate();

    listAppsThenCompleteUpdate(hook, []);

    expect(hook.onReturn).toHaveBeenCalledTimes(1);
    expect(hook.onReturn).toHaveBeenCalledWith({ updated: true });
    expect(hook.result.current.phase).toBe("idle");
    expect(drawerProps().withAppsToReinstall).toBe(false);
  });

  it("should reinstall the apps one after the other once the update completed", () => {
    const hook = renderUpdate();

    listAppsThenCompleteUpdate(hook, ["Bitcoin", "Ethereum"]);

    expect(hook.onReturn).not.toHaveBeenCalled();
    expect(hook.result.current.phase).toBe("restoring");
    expect(mockAppHook).toHaveBeenLastCalledWith(device, {
      appName: "BOLOS",
      dependencies: [{ appName: "Bitcoin" }, { appName: "Ethereum" }],
      withInlineInstallProgress: true,
      allowPartialDependencies: true,
    });
  });

  it("should expose the state of each app while they are reinstalled", () => {
    const hook = renderUpdate();
    listAppsThenCompleteUpdate(hook, ["Bitcoin", "Ethereum", "Solana"]);

    appState = {
      ...idleAppState,
      listedApps: true,
      installQueue: ["Ethereum", "Solana"],
      currentAppOp: { name: "Ethereum" },
    };
    hook.rerender();

    expect(hook.result.current.apps).toEqual([
      { name: "Bitcoin", state: "done" },
      { name: "Ethereum", state: "installing" },
      { name: "Solana", state: "waiting" },
    ]);
  });

  it("should reset the app action once a restore session ends", () => {
    const hook = renderUpdate();
    listAppsThenCompleteUpdate(hook, ["Bitcoin"]);
    expect(appState.onRetry).not.toHaveBeenCalled();

    appState = { ...idleAppState, listedApps: true, opened: true };
    hook.rerender();

    expect(appState.onRetry).toHaveBeenCalledTimes(1);
  });

  it("should expose the allow manager state while the apps are reinstalled", () => {
    const hook = renderUpdate();
    listAppsThenCompleteUpdate(hook, ["Bitcoin"]);

    appState = { ...idleAppState, allowManagerRequested: true };
    hook.rerender();

    expect(hook.result.current.isAllowManagerOpen).toBe(true);
  });

  it("should report an app the device cannot install as skipped", () => {
    const hook = renderUpdate();
    listAppsThenCompleteUpdate(hook, ["Bitcoin", "Ethereum"]);

    appState = {
      ...idleAppState,
      listedApps: true,
      installQueue: ["Bitcoin", "Ethereum"],
      currentAppOp: { name: "Bitcoin" },
      requiresAppInstallation: { appName: "Bitcoin", appNames: ["Bitcoin", "Ethereum"] },
    };
    hook.rerender();

    expect(hook.result.current.apps).toEqual([
      { name: "Bitcoin", state: "skipped" },
      { name: "Ethereum", state: "waiting" },
    ]);
  });

  it("should go back once the last app is missing from the device", () => {
    const hook = renderUpdate();
    listAppsThenCompleteUpdate(hook, ["Bitcoin"]);

    appState = {
      ...idleAppState,
      currentAppOp: { name: "Bitcoin" },
      requiresAppInstallation: { appName: "Bitcoin", appNames: ["Bitcoin"] },
    };
    hook.rerender();

    expect(hook.onReturn).toHaveBeenCalledWith({ updated: true });
    expect(hook.result.current.phase).toBe("idle");
  });

  it("should stop asking when the user refuses allow manager", () => {
    const hook = renderUpdate();
    listAppsThenCompleteUpdate(hook, ["Bitcoin", "Ethereum"]);

    const refusal = new Error("refused");
    refusal.name = "UserRefusedAllowManager";
    appState = { ...idleAppState, error: refusal };
    hook.rerender();

    expect(hook.onReturn).toHaveBeenCalledTimes(1);
    expect(hook.onReturn).toHaveBeenCalledWith({ updated: true });
  });

  it("should go back as not updated and reinstall nothing when the update is abandoned", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    managerState = { ...idleManagerState, result: installedApps("Bitcoin") };
    hook.rerender();

    act(() => drawerProps().onRequestClose());

    expect(hook.onReturn).toHaveBeenCalledWith({ updated: false });
    expect(hook.result.current.phase).toBe("idle");
    expect(mockAppHook).not.toHaveBeenCalledWith(device, expect.anything());
  });

  it("should treat the close button after a completed update as completed", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    managerState = { ...idleManagerState, result: installedApps("Bitcoin") };
    hook.rerender();

    act(() => {
      drawerProps().setFirmwareUpdateCompleted(true);
      drawerProps().onRequestClose();
    });

    expect(hook.result.current.phase).toBe("restoring");
  });

  it("should not go back twice when the update closes twice", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    managerState = { ...idleManagerState, result: installedApps() };
    hook.rerender();

    act(() => {
      drawerProps().onDrawerClose();
      drawerProps().onRequestClose();
    });

    expect(hook.onReturn).toHaveBeenCalledTimes(1);
  });

  it("should keep the update closed when the listing fails", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    const listingFailure = new Error("listing failed");

    managerState = { ...idleManagerState, error: listingFailure };
    hook.rerender();

    expect(hook.result.current.listingError).toBe(listingFailure);
    expect(hook.result.current.phase).toBe("listing");
    expect(mockSetDrawer).not.toHaveBeenCalled();
    expect(hook.onReturn).not.toHaveBeenCalled();
  });

  it("should go back as not updated when the listing is cancelled after a failure", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    managerState = { ...idleManagerState, error: new Error("listing failed") };
    hook.rerender();

    act(() => hook.result.current.cancel());

    expect(hook.onReturn).toHaveBeenCalledTimes(1);
    expect(hook.onReturn).toHaveBeenCalledWith({ updated: false });
    expect(hook.result.current.phase).toBe("idle");
  });

  it("should list the apps again when retried after a listing failure", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    const retryListing = jest.fn();
    managerState = {
      ...idleManagerState,
      error: new Error("listing failed"),
      onRetry: retryListing,
    };
    hook.rerender();

    act(() => hook.result.current.retry());

    expect(retryListing).toHaveBeenCalledTimes(1);
    expect(hook.result.current.listingError).toBeNull();
  });

  it("should not list the apps of a device that is not onboarded", () => {
    const hook = renderUpdate();
    const notOnboarded = {
      ...update,
      deviceInfo: { onboarded: false, isRecoveryMode: false } as DeviceInfo,
    };

    act(() => hook.result.current.openFirmwareUpdate(notOnboarded, hook.onReturn));

    expect(hook.result.current.phase).toBe("updating");
    expect(drawerProps()).toMatchObject({ withAppsToReinstall: false, installed: [] });
  });

  it("should not reinstall apps when the update does not uninstall them", () => {
    mockWillUninstallApps.mockReturnValue(false);
    const hook = renderUpdate();

    listAppsThenCompleteUpdate(hook, ["Bitcoin"]);

    expect(hook.onReturn).toHaveBeenCalledWith({ updated: true });
    expect(hook.result.current.phase).toBe("idle");
  });

  it("should return as not updated when there is no device for the update request", () => {
    const hook = renderUpdate(null);

    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));

    expect(hook.result.current.phase).toBe("idle");
    expect(hook.onReturn).toHaveBeenCalledWith({ updated: false });
    expect(mockSetDrawer).not.toHaveBeenCalled();
  });

  it("should go back once as not updated when the device is lost in the render that lists its apps", () => {
    let currentDevice: Device | null = device;
    const onReturn = jest.fn();
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device: currentDevice, connect: mockConnect }),
    );
    act(() => hook.result.current.openFirmwareUpdate(update, onReturn));

    currentDevice = null;
    managerState = { ...idleManagerState, result: installedApps("Bitcoin") };
    hook.rerender();

    expect(onReturn).toHaveBeenCalledTimes(1);
    expect(onReturn).toHaveBeenCalledWith({ updated: false });
    expect(hook.result.current.phase).toBe("idle");
  });

  it("should close the update drawer it opened when it unmounts", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    managerState = { ...idleManagerState, result: installedApps() };
    hook.rerender();
    mockSetDrawer.mockClear();

    hook.unmount();

    expect(mockSetDrawer).toHaveBeenCalledWith();
  });

  it("should not list the apps of a device in OSU or bootloader mode", () => {
    const hook = renderUpdate();
    const inOsu = {
      ...update,
      deviceInfo: { onboarded: true, isRecoveryMode: false, isOSU: true, isBootloader: false },
    } as FirmwareUpdateRequest;

    act(() => hook.result.current.openFirmwareUpdate(inOsu, hook.onReturn));

    expect(hook.result.current.phase).toBe("updating");
    expect(drawerProps().installed).toEqual([]);
  });

  it("should not reuse the result of an earlier listing", () => {
    managerState = { ...idleManagerState, result: installedApps("Bitcoin") };
    const hook = renderUpdate();

    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    expect(hook.result.current.phase).toBe("listing");
    expect(mockSetDrawer).not.toHaveBeenCalled();

    managerState = { ...idleManagerState, result: installedApps("Ethereum") };
    hook.rerender();

    expect(drawerProps().installed).toEqual([{ name: "Ethereum", version: "1.0.0" }]);
  });

  it("should not reuse the error of an earlier listing", () => {
    managerState = { ...idleManagerState, error: new Error("earlier listing failed") };
    const hook = renderUpdate();

    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    expect(hook.result.current.phase).toBe("listing");
    expect(mockSetDrawer).not.toHaveBeenCalled();

    managerState = { ...idleManagerState, error: new Error("listing failed") };
    hook.rerender();

    expect(hook.result.current.listingError?.message).toBe("listing failed");
    expect(hook.result.current.phase).toBe("listing");
    expect(mockSetDrawer).not.toHaveBeenCalled();
  });

  it("should retry the listing while the apps are listed", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    managerState = { ...idleManagerState, isLocked: true };
    hook.rerender();

    expect(hook.result.current.isLocked).toBe(true);
    act(() => hook.result.current.retry());

    expect(managerState.onRetry).toHaveBeenCalledTimes(1);
  });

  it("should skip the app that was installing when the action stops, even after an earlier app", () => {
    const hook = renderUpdate();
    listAppsThenCompleteUpdate(hook, ["Bitcoin", "Ethereum"]);

    appState = {
      ...idleAppState,
      listedApps: true,
      installQueue: ["Bitcoin", "Ethereum"],
      currentAppOp: { name: "Bitcoin" },
    };
    hook.rerender();
    appState = { ...idleAppState, listedApps: true, installQueue: ["Ethereum"] };
    hook.rerender();
    appState = {
      ...idleAppState,
      listedApps: true,
      installQueue: ["Ethereum"],
      currentAppOp: { name: "Ethereum" },
    };
    hook.rerender();
    // A missing app clears currentAppOp, so the failed app is the last one seen installing.
    appState = {
      ...idleAppState,
      listedApps: true,
      requiresAppInstallation: { appName: "Ethereum", appNames: ["Ethereum"] },
    };
    hook.rerender();

    expect(mockAppHook).toHaveBeenLastCalledWith(
      device,
      expect.objectContaining({ dependencies: [{ appName: "Bitcoin" }] }),
    );
    expect(hook.onReturn).not.toHaveBeenCalled();
  });
});

describe("useFirmwareUpdateWithAppsRestore reset", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    managerState = { ...idleManagerState };
    appState = { ...idleAppState };
    mockManagerHook.mockImplementation(() => managerState);
    mockAppHook.mockImplementation(() => appState);
    mockWillUninstallApps.mockReturnValue(true);
  });

  it("drops the listing without a result and leaves the flow idle", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    expect(hook.result.current.phase).toBe("listing");

    act(() => hook.result.current.reset());

    expect(hook.result.current.phase).toBe("idle");
    expect(hook.onReturn).not.toHaveBeenCalled();
  });

  it("keeps the same reset identity when the restore retry callback changes", () => {
    const hook = renderUpdate();
    const initialReset = hook.result.current.reset;

    const retryAfterDeviceChange = jest.fn();
    appState = { ...idleAppState, onRetry: retryAfterDeviceChange };
    hook.rerender();

    expect(hook.result.current.reset).toBe(initialReset);
  });

  it("does nothing when reset is called while idle", () => {
    const hook = renderUpdate();
    const idleRetry = jest.fn();
    appState = { ...idleAppState, onRetry: idleRetry };
    hook.rerender();
    mockSetDrawer.mockClear();

    act(() => hook.result.current.reset());

    expect(idleRetry).not.toHaveBeenCalled();
    expect(mockSetDrawer).not.toHaveBeenCalled();
  });

  it("does not retry the restore action when reset is called during listing", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    const restoreRetry = jest.fn();
    appState = { ...idleAppState, onRetry: restoreRetry };
    hook.rerender();

    act(() => hook.result.current.reset());

    expect(restoreRetry).not.toHaveBeenCalled();
    expect(hook.result.current.phase).toBe("idle");
  });

  it("retries the latest restore callback when reset is called during restore", () => {
    const hook = renderUpdate();
    listAppsThenCompleteUpdate(hook, ["Bitcoin"]);
    const latestRetry = jest.fn();
    appState = { ...idleAppState, onRetry: latestRetry };
    hook.rerender();

    act(() => hook.result.current.reset());

    expect(latestRetry).toHaveBeenCalledTimes(1);
  });

  it("closes the update drawer it opened", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    managerState = { ...idleManagerState, result: installedApps("Bitcoin") };
    hook.rerender();
    expect(hook.result.current.phase).toBe("updating");
    mockSetDrawer.mockClear();

    act(() => hook.result.current.reset());

    expect(mockSetDrawer).toHaveBeenCalledWith();
    expect(hook.onReturn).not.toHaveBeenCalled();
  });

  it("ignores the late close of the dropped drawer", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    managerState = { ...idleManagerState, result: installedApps("Bitcoin") };
    hook.rerender();
    const lateDrawer = drawerProps();

    act(() => hook.result.current.reset());
    act(() => {
      lateDrawer.setFirmwareUpdateCompleted(true);
      lateDrawer.onDrawerClose();
    });

    expect(hook.onReturn).not.toHaveBeenCalled();
    expect(hook.result.current.phase).toBe("idle");
  });

  it("ignores a late completion of the dropped drawer, so the next update is not completed", () => {
    const hook = renderUpdate();
    act(() => hook.result.current.openFirmwareUpdate(update, hook.onReturn));
    managerState = { ...idleManagerState, result: installedApps("Bitcoin") };
    hook.rerender();
    const droppedDrawer = drawerProps();
    act(() => hook.result.current.reset());

    const nextReturn = jest.fn();
    act(() => hook.result.current.openFirmwareUpdate(update, nextReturn));
    managerState = { ...idleManagerState, result: installedApps("Bitcoin") };
    hook.rerender();
    expect(hook.result.current.phase).toBe("updating");
    const nextDrawer = latestDrawerProps();

    act(() => {
      droppedDrawer.setFirmwareUpdateCompleted(true);
      nextDrawer.onDrawerClose();
    });

    expect(nextReturn).toHaveBeenCalledWith({ updated: false });
    expect(hook.result.current.phase).toBe("idle");
  });
});
