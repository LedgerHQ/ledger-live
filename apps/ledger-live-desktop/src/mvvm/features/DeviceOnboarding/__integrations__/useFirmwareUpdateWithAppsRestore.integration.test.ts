import { Subject } from "rxjs";
import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";
import { act, renderHook, waitFor } from "tests/testSetup";
import {
  useFirmwareUpdateWithAppsRestore,
  type FirmwareUpdateRequest,
} from "../hooks/useFirmwareUpdateWithAppsRestore";

// The real action hooks run on top of these streams. The streams stand in for the device
// events that connectApp and connectManager emit.
let appEvents: Subject<unknown>;
let managerEvents: Subject<unknown>;
const mockConnectAppExec = jest.fn();

jest.mock("@ledgerhq/live-common/hw/connectApp", () => ({
  __esModule: true,
  default: () => (input: unknown) => {
    mockConnectAppExec(input);
    return appEvents.asObservable();
  },
}));

jest.mock("@ledgerhq/live-common/hw/connectManager", () => ({
  __esModule: true,
  default: () => () => managerEvents.asObservable(),
}));

const mockSetDrawer = jest.fn();

jest.mock("~/renderer/drawers/Provider", () => ({
  setDrawer: (...args: unknown[]) => mockSetDrawer(...args),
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
    firmwareUpdateWillUninstallApps: () => true,
    firmwareUpdateNeedsLegacyBlueResetInstructions: () => false,
  },
}));

type DrawerProps = {
  onDrawerClose: () => void;
  setFirmwareUpdateCompleted: (completed: boolean) => void;
};

const device: Device = { deviceId: "device-1", modelId: DeviceModelId.stax, wired: true };
const mockConnect = jest.fn();
const update: FirmwareUpdateRequest = {
  deviceInfo: { onboarded: true, isRecoveryMode: false } as DeviceInfo,
  firmwareUpdateContext: {} as FirmwareUpdateContext,
};

function drawerProps(): DrawerProps {
  const call = mockSetDrawer.mock.calls.find(([component]) => component !== undefined);
  return call?.[1];
}

// Lets the requirement resolution and the subscriptions of the action hooks run.
async function flush(): Promise<void> {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });
}

async function emitApp(...events: unknown[]): Promise<void> {
  await flush();
  act(() => events.forEach(event => appEvents.next(event)));
  await flush();
}

async function listInstalledApps(installed: string[]): Promise<void> {
  await flush();
  act(() => {
    managerEvents.next({ type: "result", result: { installed: installedItems(installed) } });
  });
  await flush();
}

function installedItems(names: string[]) {
  return names.map(name => ({ name, version: "1.0.0" }));
}

async function openAndListApps(
  result: { current: ReturnType<typeof useFirmwareUpdateWithAppsRestore> },
  installed: string[],
  onReturn: (r: { updated: boolean }) => void,
): Promise<void> {
  act(() => result.current.openFirmwareUpdate(update, onReturn));
  await listInstalledApps(installed);
}

async function completeUpdate(): Promise<void> {
  await act(async () => {
    drawerProps().setFirmwareUpdateCompleted(true);
    drawerProps().onDrawerClose();
  });
  await flush();
}

describe("useFirmwareUpdateWithAppsRestore with the real action hooks", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    appEvents = new Subject<unknown>();
    managerEvents = new Subject<unknown>();
  });

  it("should reinstall the apps on the updated device and go back as updated", async () => {
    const onReturn = jest.fn();
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device, connect: mockConnect }),
    );

    await openAndListApps(hook.result, ["Bitcoin", "Ethereum"], onReturn);
    await completeUpdate();
    expect(hook.result.current.phase).toBe("restoring");

    await emitApp(
      { type: "listing-apps" },
      { type: "listed-apps", installQueue: ["Bitcoin", "Ethereum"] },
      {
        type: "inline-install",
        progress: 0,
        itemProgress: 0,
        currentAppOp: { name: "Bitcoin" },
        installQueue: ["Bitcoin", "Ethereum"],
      },
    );
    expect(hook.result.current.apps).toEqual([
      { name: "Bitcoin", state: "installing" },
      { name: "Ethereum", state: "waiting" },
    ]);

    await emitApp({ type: "opened" });

    expect(onReturn).toHaveBeenCalledTimes(1);
    expect(onReturn).toHaveBeenCalledWith({ updated: true });
    expect(hook.result.current.phase).toBe("idle");
  });

  it("should reinstall the apps again when a second update restores them in the same mount", async () => {
    const firstOnReturn = jest.fn();
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device, connect: mockConnect }),
    );
    await openAndListApps(hook.result, ["Bitcoin"], firstOnReturn);
    await completeUpdate();
    await emitApp(
      { type: "listing-apps" },
      { type: "listed-apps", installQueue: ["Bitcoin"] },
      { type: "opened" },
    );
    expect(firstOnReturn).toHaveBeenCalledWith({ updated: true });

    mockSetDrawer.mockClear();
    mockConnectAppExec.mockClear();
    appEvents = new Subject<unknown>();
    managerEvents = new Subject<unknown>();
    const secondOnReturn = jest.fn();
    await openAndListApps(hook.result, ["Ethereum"], secondOnReturn);
    await completeUpdate();

    expect(hook.result.current.phase).toBe("restoring");
    expect(secondOnReturn).not.toHaveBeenCalled();
    expect(mockConnectAppExec).toHaveBeenCalled();

    await emitApp(
      { type: "listing-apps" },
      { type: "listed-apps", installQueue: ["Ethereum"] },
      {
        type: "inline-install",
        progress: 0,
        itemProgress: 0,
        currentAppOp: { name: "Ethereum" },
        installQueue: ["Ethereum"],
      },
    );
    expect(hook.result.current.apps).toEqual([{ name: "Ethereum", state: "installing" }]);

    await emitApp({ type: "opened" });

    expect(secondOnReturn).toHaveBeenCalledTimes(1);
    expect(secondOnReturn).toHaveBeenCalledWith({ updated: true });
    expect(hook.result.current.phase).toBe("idle");
  });

  it("should expose a locked device during the reinstall and restart the action on retry", async () => {
    const onReturn = jest.fn();
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device, connect: mockConnect }),
    );
    await openAndListApps(hook.result, ["Bitcoin"], onReturn);
    await completeUpdate();

    await emitApp({ type: "listing-apps" }, { type: "lockedDevice" });
    // The action holds the locked event for 800 ms before it reaches the hook.
    await waitFor(() => expect(hook.result.current.isLocked).toBe(true));
    expect(onReturn).not.toHaveBeenCalled();

    const execsBeforeRetry = mockConnectAppExec.mock.calls.length;
    act(() => hook.result.current.retry());
    await flush();

    expect(mockConnectAppExec.mock.calls.length).toBeGreaterThan(execsBeforeRetry);
    expect(hook.result.current.isLocked).toBe(false);
  });

  it("should skip an app the device cannot install and carry on with the others", async () => {
    const onReturn = jest.fn();
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device, connect: mockConnect }),
    );
    await openAndListApps(hook.result, ["Bitcoin", "Ethereum"], onReturn);
    await completeUpdate();

    await emitApp(
      { type: "listing-apps" },
      { type: "listed-apps", installQueue: ["Bitcoin", "Ethereum"] },
      {
        type: "inline-install",
        progress: 0,
        itemProgress: 0,
        currentAppOp: { name: "Ethereum" },
        installQueue: ["Bitcoin", "Ethereum"],
      },
    );
    // A separate event, as on a device: the install of Ethereum is seen before it stops.
    // The device reports the first app of the plan, not the one that ran out of space.
    await emitApp({
      type: "app-not-installed",
      appName: "Bitcoin",
      appNames: ["Bitcoin", "Ethereum"],
    });
    await waitFor(() =>
      expect(hook.result.current.apps).toEqual([
        { name: "Bitcoin", state: "waiting" },
        { name: "Ethereum", state: "skipped" },
      ]),
    );
    expect(onReturn).not.toHaveBeenCalled();
    expect(mockConnectAppExec).toHaveBeenLastCalledWith(
      expect.objectContaining({
        request: expect.objectContaining({ dependencies: ["Bitcoin"] }),
      }),
    );

    await emitApp({ type: "listing-apps" }, { type: "opened" });

    expect(onReturn).toHaveBeenCalledWith({ updated: true });
    expect(hook.result.current.phase).toBe("idle");
  });

  it("should keep the update closed when the listing fails, and go back when cancelled", async () => {
    const onReturn = jest.fn();
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device, connect: mockConnect }),
    );
    act(() => hook.result.current.openFirmwareUpdate(update, onReturn));
    await flush();

    act(() => managerEvents.next({ type: "error", error: new Error("listing failed") }));
    await waitFor(() => expect(hook.result.current.listingError?.message).toBe("listing failed"));

    expect(hook.result.current.phase).toBe("listing");
    expect(mockSetDrawer).not.toHaveBeenCalled();
    expect(onReturn).not.toHaveBeenCalled();

    act(() => hook.result.current.cancel());

    expect(onReturn).toHaveBeenCalledWith({ updated: false });
    expect(hook.result.current.phase).toBe("idle");
  });

  it("should go back as not updated when the device is lost while its apps are listed", async () => {
    const onReturn = jest.fn();
    let currentDevice: Device | null = device;
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device: currentDevice, connect: mockConnect }),
    );
    act(() => hook.result.current.openFirmwareUpdate(update, onReturn));
    expect(hook.result.current.phase).toBe("listing");

    currentDevice = null;
    hook.rerender();

    expect(onReturn).toHaveBeenCalledWith({ updated: false });
    expect(hook.result.current.phase).toBe("idle");
  });
});

describe("useFirmwareUpdateWithAppsRestore install failure with the real action", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    appEvents = new Subject<unknown>();
    managerEvents = new Subject<unknown>();
  });

  it("should stop the restore on an install error and retry it without skipping the app", async () => {
    const onReturn = jest.fn();
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device, connect: mockConnect }),
    );
    await openAndListApps(hook.result, ["Bitcoin", "Ethereum"], onReturn);
    await completeUpdate();

    await emitApp(
      { type: "listing-apps" },
      { type: "listed-apps", installQueue: ["Bitcoin", "Ethereum"] },
      {
        type: "inline-install",
        progress: 0,
        itemProgress: 0,
        currentAppOp: { name: "Bitcoin" },
        installQueue: ["Bitcoin", "Ethereum"],
      },
      { type: "error", error: new Error("install failed") },
    );
    // The action holds the error for 800 ms before it reaches the hook.
    await waitFor(() => expect(hook.result.current.restoreError?.message).toBe("install failed"));
    expect(hook.result.current.phase).toBe("restoring");
    expect(hook.result.current.apps).toEqual([
      { name: "Bitcoin", state: "waiting" },
      { name: "Ethereum", state: "waiting" },
    ]);
    expect(onReturn).not.toHaveBeenCalled();

    const execsBeforeRetry = mockConnectAppExec.mock.calls.length;
    act(() => hook.result.current.retry());
    await flush();

    expect(mockConnectAppExec.mock.calls.length).toBeGreaterThan(execsBeforeRetry);
    expect(hook.result.current.restoreError).toBeNull();
  });

  it("should wait for the device when the connection drops during an install, and resume it", async () => {
    const onReturn = jest.fn();
    let currentDevice: Device | null = device;
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device: currentDevice, connect: mockConnect }),
    );
    await openAndListApps(hook.result, ["Bitcoin"], onReturn);
    await completeUpdate();

    const secureChannelError = Object.assign(new Error("secure channel lost"), {
      _tag: "SecureChannelError",
      originalError: Object.assign(new Error("device disconnected"), {
        _tag: "DeviceDisconnectedWhileSendingError",
      }),
    });
    await emitApp(
      { type: "listing-apps" },
      { type: "listed-apps", installQueue: ["Bitcoin"] },
      {
        type: "inline-install",
        progress: 0,
        itemProgress: 0,
        currentAppOp: { name: "Bitcoin" },
        installQueue: ["Bitcoin"],
      },
      { type: "error", error: secureChannelError },
    );
    await waitFor(() => expect(hook.result.current.phase).toBe("reconnecting"));
    expect(hook.result.current.restoreError).toBeNull();
    expect(hook.result.current.apps).toEqual([{ name: "Bitcoin", state: "waiting" }]);
    expect(onReturn).not.toHaveBeenCalled();
    expect(mockConnect).toHaveBeenCalledWith(device);

    const reconnectedDevice: Device = { ...device };
    currentDevice = reconnectedDevice;
    hook.rerender();

    expect(hook.result.current.phase).toBe("restoring");
    expect(mockConnectAppExec).toHaveBeenLastCalledWith(
      expect.objectContaining({
        request: expect.objectContaining({ dependencies: ["Bitcoin"] }),
      }),
    );

    await emitApp({ type: "listing-apps" }, { type: "opened" });

    expect(onReturn).toHaveBeenCalledWith({ updated: true });
    expect(hook.result.current.phase).toBe("idle");
  });

  it("should wait for the device when the action drops it without an error, and resume it", async () => {
    const onReturn = jest.fn();
    let currentDevice: Device | null = device;
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device: currentDevice, connect: mockConnect }),
    );
    await openAndListApps(hook.result, ["Bitcoin"], onReturn);
    await completeUpdate();

    await emitApp(
      { type: "listing-apps" },
      { type: "listed-apps", installQueue: ["Bitcoin"] },
      { type: "deviceChange", device },
      { type: "disconnected", expected: false },
    );

    await waitFor(() => expect(hook.result.current.phase).toBe("reconnecting"));
    expect(hook.result.current.restoreError).toBeNull();
    expect(hook.result.current.apps).toEqual([{ name: "Bitcoin", state: "waiting" }]);
    expect(onReturn).not.toHaveBeenCalled();
    expect(mockConnect).toHaveBeenCalledWith(device);

    currentDevice = { ...device };
    hook.rerender();

    expect(hook.result.current.phase).toBe("restoring");
    expect(mockConnectAppExec).toHaveBeenLastCalledWith(
      expect.objectContaining({
        request: expect.objectContaining({ dependencies: ["Bitcoin"] }),
      }),
    );

    await emitApp({ type: "listing-apps" }, { type: "opened" });

    expect(onReturn).toHaveBeenCalledWith({ updated: true });
  });

  it("should not treat the action's first empty device as a drop", async () => {
    const onReturn = jest.fn();
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device, connect: mockConnect }),
    );
    await openAndListApps(hook.result, ["Bitcoin"], onReturn);
    await completeUpdate();

    await emitApp({ type: "listing-apps" }, { type: "listed-apps", installQueue: ["Bitcoin"] });

    expect(hook.result.current.phase).toBe("restoring");
    expect(mockConnect).not.toHaveBeenCalled();
  });

  it("should wait for the device when it is unplugged during the reinstall", async () => {
    const onReturn = jest.fn();
    let currentDevice: Device | null = device;
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device: currentDevice, connect: mockConnect }),
    );
    await openAndListApps(hook.result, ["Bitcoin", "Ethereum"], onReturn);
    await completeUpdate();

    currentDevice = null;
    hook.rerender();

    expect(hook.result.current.phase).toBe("reconnecting");
    expect(hook.result.current.restoreError).toBeNull();
    expect(onReturn).not.toHaveBeenCalled();

    currentDevice = { ...device };
    hook.rerender();

    expect(hook.result.current.phase).toBe("restoring");
    expect(mockConnectAppExec).toHaveBeenLastCalledWith(
      expect.objectContaining({
        request: expect.objectContaining({ dependencies: ["Bitcoin", "Ethereum"] }),
      }),
    );
  });

  it("should keep the reconnect target and allow retry when unplugged before closing the update", async () => {
    const onReturn = jest.fn();
    let currentDevice: Device | null = device;
    const hook = renderHook(() =>
      useFirmwareUpdateWithAppsRestore({ device: currentDevice, connect: mockConnect }),
    );
    await openAndListApps(hook.result, ["Bitcoin"], onReturn);
    act(() => drawerProps().setFirmwareUpdateCompleted(true));
    currentDevice = null;
    hook.rerender();

    jest.useFakeTimers();
    try {
      act(() => drawerProps().onDrawerClose());
      expect(hook.result.current.phase).toBe("reconnecting");
      expect(mockConnect).toHaveBeenCalledTimes(1);
      expect(mockConnect).toHaveBeenLastCalledWith(device);

      act(() => {
        jest.advanceTimersByTime(30_000);
      });
      expect(hook.result.current.restoreError?.message).toBe(
        "The device did not reconnect in time",
      );

      mockConnect.mockClear();
      act(() => jest.advanceTimersByTime(4_000));
      expect(mockConnect).not.toHaveBeenCalled();

      act(() => hook.result.current.retry());
      expect(mockConnect).toHaveBeenCalledTimes(1);
      expect(mockConnect).toHaveBeenLastCalledWith(device);
      expect(hook.result.current.restoreError).toBeNull();
      expect(onReturn).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });
});
