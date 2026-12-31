import React from "react";
import { BehaviorSubject, NEVER, Subject } from "rxjs";
import {
  DeviceActionStatus,
  DeviceModelId,
  UserInteractionRequired,
} from "@ledgerhq/device-management-kit";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { DeviceModelId as WalletModel } from "@ledgerhq/types-devices";
import { mockDeviceBackup, mockOsUpdate } from "@domain/entity-device-os-update/schema.mock";
import {
  ApplyUpdatesStateType,
  OsUpdatesOrchestratorUseCase,
  OsUpdatesSteps,
} from "@features/platform-device-os-update";
import { track } from "@shared/analytics";
import { setOverride } from "@shared/feature-flags";
import { act, render, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import { deviceBackupStorage } from "LLD/features/OsUpdate/storage/deviceBackupStorage";
import { DeviceOnboardingUpdateDialogs } from "../components/DeviceOnboardingUpdateDialogs";
import { useFirmwareUpdateHandoverAdapter } from "../hooks/useFirmwareUpdateHandoverAdapter";

const connected = {
  id: "selected",
  name: "Ledger Stax",
  type: "USB",
  transport: "web-hid",
  sessionId: "selected-session",
  modelId: DeviceModelId.STAX,
};
const device = {
  deviceId: connected.id,
  deviceName: connected.name,
  modelId: WalletModel.stax,
  wired: true,
};
const discovered = { id: "usb-1", deviceModel: { model: DeviceModelId.STAX } };
const second = { ...discovered, id: "usb-2" };
const otherPath = [mockOsUpdate({ shouldFlashMcu: true })];
const last = mockOsUpdate();
const path = [
  mockOsUpdate({ finalFirmware: { ...last.finalFirmware, name: "1.5.0", version: "1.5.0" } }),
  last,
];
const send = jest.fn();
const reconnect = jest.fn();
const connector = { connect: jest.fn(() => NEVER) };
const mockDmk = {
  getConnectedDevice: jest.fn(() => connected),
  listenToConnectedDevices: jest.fn(),
  listenToAvailableDevices: jest.fn(),
  executeDeviceAction: jest.fn(),
};

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => mockDmk,
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(async () => undefined),
}));

type Input = {
  seeded?: boolean;
  version?: string;
  sessionId?: string;
  machineState?: string;
  devices?: (typeof discovered)[];
  sessions?: (typeof connected)[];
};

function Handover({
  seeded = false,
  version = "1.4.0",
  sessionId = connected.sessionId,
  machineState = seeded
    ? "postSetupFirmware.firmwareUpdateDelegated"
    : "checks.firmwareUpdateDelegated",
}: Readonly<Input>) {
  const dmk = useDeviceManagementKit();
  const { updateFlow } = useFirmwareUpdateHandoverAdapter({
    device,
    connector,
    machineState,
    currentSessionId: sessionId,
    offer: {
      dmk,
      deviceId: connected.id,
      sessionId: connected.sessionId,
      deviceModelId: connected.modelId,
      isOnboarded: seeded,
      firmwareVersion: version,
    },
    send,
    onReconnectRequired: reconnect,
  });
  return (
    <DeviceOnboardingUpdateDialogs
      sessionDevice={{ sessionId, modelId: connected.modelId, name: connected.name, wired: true }}
      updateFlow={updateFlow}
    />
  );
}

function setup(input: Input = {}) {
  const devices = new BehaviorSubject(input.devices ?? [discovered]);
  const sessions = new BehaviorSubject(input.sessions ?? [connected]);
  const action = new Subject<unknown>();
  const cancel = jest.fn();
  mockDmk.listenToAvailableDevices.mockReturnValue(devices);
  mockDmk.listenToConnectedDevices.mockReturnValue(sessions);
  mockDmk.executeDeviceAction.mockReturnValue({ observable: action, cancel });
  const view = render(<Handover {...input} />, {
    initialState: {
      ...withFlagOverrides({
        deviceOnboarding: { enabled: true },
        ldmkOsUpdates: { enabled: true },
        deviceOnboardingOsUpdate: { enabled: true },
      }),
      deviceOsUpdate: { osUpdates: otherPath, hasBackup: true },
    },
  });
  const resolve = async () => {
    await waitFor(() =>
      expect(mockDmk.executeDeviceAction).toHaveBeenCalledWith(
        expect.objectContaining({ sessionId: connected.sessionId }),
      ),
    );
    await act(async () => action.next({ status: DeviceActionStatus.Completed, output: path }));
    return screen.findByTestId("os-update-whats-new-screen");
  };
  return { ...view, action, devices, sessions, cancel, resolve };
}

describe("Device onboarding OS update", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should keep the entry flags and report a close without skipping the offer", async () => {
    const { user, store, resolve } = setup();
    act(() => {
      store.dispatch(setOverride({ key: "deviceOnboardingOsUpdate", value: { enabled: false } }));
    });
    expect(await resolve()).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
    expect(reconnect).not.toHaveBeenCalled();
  });

  it("should wait for a unique USB target both before resolution and before Start", async () => {
    const { devices, resolve } = setup({ devices: [discovered, second] });
    const warning = "Disconnect the other Ledger devices";
    expect(await screen.findByText(warning)).toBeVisible();
    expect(mockDmk.executeDeviceAction).not.toHaveBeenCalled();
    act(() => devices.next([discovered]));
    expect(await resolve()).toBeVisible();
    act(() => devices.next([discovered, second]));
    expect(screen.getByText(warning)).toBeVisible();
    expect(screen.queryByTestId("os-update-whats-new-start-button")).toBeNull();
    act(() => devices.next([discovered]));
    expect(await screen.findByTestId("os-update-whats-new-start-button")).toBeVisible();
    expect(mockDmk.executeDeviceAction).toHaveBeenCalledTimes(1);
  });

  it("should not resolve an update for unsupported USB firmware", async () => {
    const { user } = setup({ version: "0.9.0" });
    await user.click(await screen.findByRole("button", { name: "Back" }));
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "neverOpened",
    });
    expect(mockDmk.executeDeviceAction).not.toHaveBeenCalled();
  });

  it("should resume when DMK drops the unplugged session without another discovery event", async () => {
    const other = { ...connected, id: "other", sessionId: "other-session" };
    const { devices, sessions, resolve } = setup({
      devices: [discovered, second],
      sessions: [connected, other],
    });
    act(() => devices.next([discovered]));
    expect(screen.getByText("Disconnect the other Ledger devices")).toBeVisible();
    expect(mockDmk.executeDeviceAction).not.toHaveBeenCalled();

    act(() => sessions.next([connected]));
    expect(await resolve()).toBeVisible();
    expect(mockDmk.executeDeviceAction).toHaveBeenCalledTimes(1);
  });

  it("should not resume on the remaining Ledger when the selected session disappears", async () => {
    const other = { ...connected, id: "other", sessionId: "other-session" };
    const { sessions } = setup({ sessions: [connected, other] });
    act(() => sessions.next([other]));
    await waitFor(() =>
      expect(send).toHaveBeenCalledWith({
        type: "FIRMWARE_UPDATE_FLOW_CLOSED",
        reason: "neverOpened",
      }),
    );
    expect(mockDmk.executeDeviceAction).not.toHaveBeenCalled();
  });

  it("should cancel the pending request if another Ledger of the same model appears", async () => {
    const { devices, cancel } = setup();
    await waitFor(() => expect(mockDmk.executeDeviceAction).toHaveBeenCalledTimes(1));
    act(() => devices.next([discovered, second]));
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Disconnect the other Ledger devices")).toBeVisible();
  });

  it("should close before Start if USB discovery loses the target", async () => {
    const { devices, resolve } = setup();
    expect(await resolve()).toBeVisible();
    act(() => devices.next([]));
    expect(screen.queryByTestId("os-update-whats-new-start-button")).toBeNull();
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
    expect(reconnect).not.toHaveBeenCalled();
  });

  it("should not substitute another session for the one that made the offer", async () => {
    setup({ sessionId: "replacement" });
    await waitFor(() =>
      expect(send).toHaveBeenCalledWith({
        type: "FIRMWARE_UPDATE_FLOW_CLOSED",
        reason: "neverOpened",
      }),
    );
    expect(mockDmk.executeDeviceAction).not.toHaveBeenCalled();
  });

  it("should resume the same request after unlocking the device", async () => {
    const { action, resolve } = setup();
    act(() =>
      action.next({
        status: DeviceActionStatus.Pending,
        intermediateValue: { requiredUserInteraction: UserInteractionRequired.UnlockDevice },
      }),
    );
    expect(await screen.findByText(/unlock your/i)).toBeVisible();
    expect(await resolve()).toBeVisible();
    expect(mockDmk.executeDeviceAction).toHaveBeenCalledTimes(1);
  });

  it.each(["Close", "Escape"])(
    "should cancel the DMK unlock request before returning to the offer on %s",
    async dismissal => {
      const { user, action, cancel } = setup({ seeded: true });
      act(() =>
        action.next({
          status: DeviceActionStatus.Pending,
          intermediateValue: { requiredUserInteraction: UserInteractionRequired.UnlockDevice },
        }),
      );
      const close = await screen.findByRole("button", { name: /close/i });
      if (dismissal === "Escape") await user.keyboard("{Escape}");
      else await user.click(close);
      expect(cancel).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledTimes(1);
      expect(cancel.mock.invocationCallOrder[0]).toBeLessThan(send.mock.invocationCallOrder[0]);
      expect(send).toHaveBeenCalledWith({
        type: "FIRMWARE_UPDATE_FLOW_CLOSED",
        reason: "unlockDismissed",
      });
      expect(screen.queryByText(/unlock your/i)).toBeNull();
      expect(reconnect).not.toHaveBeenCalled();
    },
  );

  it("should keep the original language across attempts without reusing another Ledger's apps", async () => {
    const run = jest.spyOn(OsUpdatesOrchestratorUseCase.prototype, "execute").mockReturnValue({
      start: jest.fn(),
      stop: jest.fn(),
      subscribe: () => ({ unsubscribe: jest.fn() }),
    });
    const model = connected.modelId;
    const savedApps = mockDeviceBackup();
    const language = mockDeviceBackup({ languageId: 2, installedApps: [] });
    await deviceBackupStorage.saveBackup(model, savedApps);
    try {
      const { user, resolve, rerender } = setup();
      await resolve();
      await user.click(screen.getByTestId("os-update-whats-new-start-button"));
      const [first] = run.mock.calls[0];
      expect(await first.storage.getBackup(model)).toBeUndefined();
      await first.storage.saveBackup(model, language);
      act(() => first.onStop());
      rerender(<Handover machineState="readingState" />);
      rerender(<Handover />);
      await resolve();
      await user.click(screen.getByTestId("os-update-whats-new-start-button"));
      const [retry] = run.mock.calls[1];
      expect(await retry.storage.getBackup(model)).toEqual(language);
      await retry.storage.removeBackup(model);
      expect(await deviceBackupStorage.getBackup(model)).toEqual(savedApps);
    } finally {
      await deviceBackupStorage.removeBackup(model);
    }
  });

  it.each([false, true])(
    "should run the whole chain once and reconnect after Finish (seeded=%s)",
    async seeded => {
      const run = jest.spyOn(OsUpdatesOrchestratorUseCase.prototype, "execute").mockReturnValue({
        start: jest.fn(),
        stop: jest.fn(),
        subscribe: listener => {
          listener({
            step: OsUpdatesSteps.APPLY_UPDATES,
            state: {
              type: ApplyUpdatesStateType.UPDATES_APPLIED,
              osVersion: "2.0.0",
              restoreResult: undefined,
            },
          });
          return { unsubscribe: jest.fn() };
        },
      });
      const { user, resolve, store, devices } = setup({ seeded });
      expect(await resolve()).toBeVisible();
      expect(screen.getByText("Version 2.0.0")).toBeVisible();
      await user.click(screen.getByTestId("os-update-whats-new-start-button"));
      act(() => devices.next([]));
      const finish = await screen.findByText("Finish");
      expect(reconnect).not.toHaveBeenCalled();
      expect(run).toHaveBeenCalledTimes(1);
      const [input] = run.mock.calls[0];
      expect(input.connectedDevice).toBe(connected);
      expect(input.osUpdates).toEqual(path);
      expect(track).toHaveBeenCalledWith(
        "osupdate_started",
        expect.objectContaining({
          origin: "onboarding",
          phase: seeded ? "afterSetup" : "beforeSetup",
          osVersionFrom: "1.4.0",
          updateCount: 2,
        }),
      );
      expect(input.storage === deviceBackupStorage).toBe(seeded);
      await user.click(finish);
      expect(reconnect).toHaveBeenCalledTimes(1);
      expect(reconnect).toHaveBeenCalledWith({ updated: true });
      expect(connector.connect).not.toHaveBeenCalled();
      expect(store.getState().deviceOsUpdate).toEqual({ osUpdates: otherPath, hasBackup: true });
    },
  );
});
