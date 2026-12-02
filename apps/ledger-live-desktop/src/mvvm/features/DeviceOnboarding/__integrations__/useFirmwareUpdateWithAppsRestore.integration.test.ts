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
    const hook = renderHook(() => useFirmwareUpdateWithAppsRestore({ device }));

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

  it("should expose a locked device during the reinstall and restart the action on retry", async () => {
    const onReturn = jest.fn();
    const hook = renderHook(() => useFirmwareUpdateWithAppsRestore({ device }));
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
    const hook = renderHook(() => useFirmwareUpdateWithAppsRestore({ device }));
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
      expect(hook.result.current.apps).toContainEqual({ name: "Ethereum", state: "skipped" }),
    );
    expect(onReturn).not.toHaveBeenCalled();

    await emitApp({ type: "listing-apps" }, { type: "opened" });

    expect(onReturn).toHaveBeenCalledWith({ updated: true });
    expect(hook.result.current.phase).toBe("idle");
  });
});

describe("useFirmwareUpdateWithAppsRestore install failure with the real action", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    appEvents = new Subject<unknown>();
    managerEvents = new Subject<unknown>();
  });

  it("should skip the app whose install failed and reinstall the next one", async () => {
    const onReturn = jest.fn();
    const hook = renderHook(() => useFirmwareUpdateWithAppsRestore({ device }));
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
    await waitFor(() =>
      expect(hook.result.current.apps).toContainEqual({ name: "Bitcoin", state: "skipped" }),
    );
    expect(onReturn).not.toHaveBeenCalled();

    await emitApp(
      { type: "listing-apps" },
      { type: "listed-apps", installQueue: ["Ethereum"] },
      { type: "opened" },
    );

    expect(onReturn).toHaveBeenCalledWith({ updated: true });
  });
});
