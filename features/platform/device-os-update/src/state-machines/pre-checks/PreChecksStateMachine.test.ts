import {
  BatteryStatusType,
  DeviceActionStatus,
  DeviceDisconnectedWhileSendingError,
  DeviceLockedError,
  DeviceModelId,
  DeviceStatus,
  DmkResultStatus,
  GlobalCommandError,
  RefusedByUserDAError,
  UnknownDAError,
  UserInteractionRequired,
  type ConnectedDevice,
  type DeviceManagementKit,
  type DeviceSessionState,
  type DiscoveredDevice,
} from "@ledgerhq/device-management-kit";
import type { Backup, OsUpdate } from "@ledgerhq/dmk-ledger-wallet";
import { Subject } from "rxjs";
import { createActor, fromCallback, type Actor, type AnyEventObject } from "xstate";
import { PreChecksStateType, type PreChecksState } from "../../types/PreChecksState";
import {
  OsUpdatesOrchestratorStateMachineEventType,
  type OsUpdatesOrchestratorStateMachineActorRef,
  type OsUpdatesOrchestratorStateMachineEvent,
} from "../orchestrator/types";
import {
  CONNECTION_TIMEOUT_MS,
  POLL_INTERVAL_MS,
  SESSION_SETTLE_TIMEOUT_MS,
} from "../shared/constants";
import { preChecksStateMachine } from "./PreChecksStateMachine";
import { PreChecksNextAction, type PreChecksStateMachineInput } from "./types";

const SESSION_ID = "session-id";
const DEVICE_ID = "device-id";
const TRANSPORT = "RN_BLE";

const CONNECTED_DEVICE: ConnectedDevice = {
  id: DEVICE_ID,
  sessionId: SESSION_ID,
  modelId: DeviceModelId.STAX,
  transport: TRANSPORT,
} as ConnectedDevice;

const DASHBOARD_APP = { name: "BOLOS", version: "2.2.3" };
const ETHEREUM_APP = { name: "Ethereum", version: "1.10.4" };

const TARGET_OS_VERSION = "2.4.0";
const AN_OS_UPDATE = { finalFirmware: { version: TARGET_OS_VERSION } } as OsUpdate;
const A_BACKUP = {} as Backup;

/** DMK does not export its `ChargingMode` enum: `NONE` is `0` and `USB` is `1`. */
const NOT_CHARGING = 0;
const CHARGING_OVER_USB = 1;

const success = (data: unknown) => ({ status: DmkResultStatus.Success, data });
const failure = (error: unknown) => ({ status: DmkResultStatus.Error, error });

const osVersion = (overrides: { isBootloader?: boolean; isOsu?: boolean } = {}) => ({
  isBootloader: false,
  isOsu: false,
  ...overrides,
});

const batteryFlags = (charging: number) => ({
  charging,
  issueCharging: false,
  issueTemperature: false,
  issueBattery: false,
});

type DeviceActionRun = {
  deviceAction: { input: unknown };
  states: Subject<unknown>;
  cancel: jest.Mock;
};

type CommandResponders = {
  getOsVersion: () => unknown;
  getBatteryStatus: (statusType: BatteryStatusType) => unknown;
  getAppAndVersion: () => unknown;
};

describe("PreChecksStateMachine", () => {
  let deviceActionRuns: DeviceActionRun[];
  let responders: CommandResponders;
  let sendCommand: jest.Mock;
  let getBackup: jest.Mock;
  let saveBackup: jest.Mock;
  let removeBackup: jest.Mock;
  let getDeviceSessionState: jest.Mock;
  let connect: jest.Mock;
  let disconnect: jest.Mock;
  let sessionState$: Subject<DeviceSessionState>;
  let availableDevices$: Subject<DiscoveredDevice[]>;
  let sessionStateUnsubscribe: jest.Mock;
  let parentEvents: OsUpdatesOrchestratorStateMachineEvent[];
  let parentRef: OsUpdatesOrchestratorStateMachineActorRef;
  let dmk: DeviceManagementKit;
  let actor: Actor<typeof preChecksStateMachine>;

  /** Flushes the microtask queue without firing any of the machine's delays. */
  const settle = async () => {
    for (let i = 0; i < 10; i++) {
      await jest.advanceTimersByTimeAsync(0);
    }
  };

  const start = (overrides: Partial<PreChecksStateMachineInput> = {}) => {
    actor = createActor(preChecksStateMachine, {
      input: {
        dmk,
        connectedDevice: CONNECTED_DEVICE,
        osUpdates: [AN_OS_UPDATE],
        storage: { getBackup, saveBackup, removeBackup },
        parentRef,
        ...overrides,
      },
    });
    actor.start();
    return settle();
  };

  const latestRun = () => deviceActionRuns[deviceActionRuns.length - 1];

  const emitPending = async (requiredUserInteraction: UserInteractionRequired) => {
    latestRun().states.next({
      status: DeviceActionStatus.Pending,
      intermediateValue: { requiredUserInteraction },
    });
    await settle();
  };

  const completeDeviceAction = async (output: unknown) => {
    const run = latestRun();
    run.states.next({ status: DeviceActionStatus.Completed, output });
    run.states.complete();
    await settle();
  };

  const failDeviceAction = async (error: unknown) => {
    const run = latestRun();
    run.states.next({ status: DeviceActionStatus.Error, error });
    run.states.complete();
    await settle();
  };

  const sentStates = () =>
    parentEvents
      .filter(event => event.type === OsUpdatesOrchestratorStateMachineEventType.STATE_UPDATE)
      .map(event => event.state as PreChecksState);

  const sentStateTypes = () => sentStates().map(state => state.type);

  const lastSentStateType = () => {
    const types = sentStateTypes();
    return types[types.length - 1];
  };

  const sentStatesOfType = <TType extends PreChecksStateType>(type: TType) =>
    sentStates().filter((state): state is Extract<PreChecksState, { type: TType }> =>
      Boolean(state.type === type),
    );

  const batteryCommandCalls = () =>
    sendCommand.mock.calls.filter(([{ command }]) => command.name === "getBatteryStatus");

  const stallNextOsVersion = () => {
    responders.getOsVersion = () => new Promise(() => undefined);
  };

  const emitSessionStatus = async (deviceStatus: DeviceStatus) => {
    sessionState$.next({ deviceStatus } as DeviceSessionState);
    await settle();
  };

  /** The device shows up again, and the session reopens on it under the id it already had. */
  const deviceComesBack = async () => {
    connect.mockResolvedValue(SESSION_ID);
    availableDevices$.next([
      {
        id: DEVICE_ID,
        name: "",
        deviceModel: { id: DEVICE_ID, model: DeviceModelId.STAX, name: "Stax" },
        transport: TRANSPORT,
      } as DiscoveredDevice,
    ]);
    await settle();
  };

  beforeEach(() => {
    jest.useFakeTimers();
    deviceActionRuns = [];
    responders = {
      getOsVersion: () => success(osVersion()),
      getBatteryStatus: statusType =>
        success(
          statusType === BatteryStatusType.BATTERY_PERCENTAGE ? 80 : batteryFlags(NOT_CHARGING),
        ),
      getAppAndVersion: () => success(DASHBOARD_APP),
    };
    sendCommand = jest.fn(async ({ command }) => {
      switch (command.name) {
        case "getOsVersion":
          return responders.getOsVersion();
        case "getBatteryStatus":
          return responders.getBatteryStatus(command.args.statusType);
        case "getAppAndVersion":
          return responders.getAppAndVersion();
        default:
          throw new Error(`Unexpected command: ${command.name}`);
      }
    });
    getBackup = jest.fn(async () => undefined);
    saveBackup = jest.fn(async () => undefined);
    removeBackup = jest.fn(async () => undefined);
    sessionState$ = new Subject<DeviceSessionState>();
    sessionStateUnsubscribe = jest.fn();
    availableDevices$ = new Subject();
    // A device that just dropped refuses connections until it is back within reach.
    connect = jest.fn(async () => {
      throw new Error("device unavailable");
    });
    disconnect = jest.fn(async () => undefined);
    getDeviceSessionState = jest.fn(() => ({
      subscribe: (observer: {
        next?: (state: DeviceSessionState) => void;
        error?: (error: unknown) => void;
        complete?: () => void;
      }) => {
        const subscription = sessionState$.subscribe(observer);
        return {
          unsubscribe: () => {
            sessionStateUnsubscribe();
            subscription.unsubscribe();
          },
        };
      },
    }));
    parentEvents = [];
    const parentActor = createActor(
      fromCallback<AnyEventObject>(({ receive }) => {
        receive(event => parentEvents.push(event as OsUpdatesOrchestratorStateMachineEvent));
      }),
    );
    parentActor.start();
    parentRef = parentActor as unknown as OsUpdatesOrchestratorStateMachineActorRef;
    dmk = {
      executeDeviceAction: jest.fn(({ deviceAction }: { deviceAction: { input: unknown } }) => {
        const run: DeviceActionRun = {
          deviceAction,
          states: new Subject(),
          cancel: jest.fn(),
        };
        deviceActionRuns.push(run);
        return { observable: run.states.asObservable(), cancel: run.cancel };
      }),
      sendCommand,
      getDeviceSessionState,
      connect,
      disconnect,
      stopDiscovering: jest.fn(async () => undefined),
      getConnectedDevice: jest.fn(() => CONNECTED_DEVICE),
      listenToAvailableDevices: jest.fn(() => availableDevices$.asObservable()),
    } as unknown as DeviceManagementKit;
  });

  afterEach(() => {
    actor?.stop();
    parentRef.stop?.();
    jest.useRealTimers();
  });

  describe("success", () => {
    it("should resolve CreateBackup when the device is on the dashboard with a pending update and a charged battery", async () => {
      await start();

      await completeDeviceAction(DASHBOARD_APP);
      await completeDeviceAction([]);

      expect(actor.getSnapshot().status).toBe("done");
      expect(actor.getSnapshot().output?.nextAction).toBe(PreChecksNextAction.CreateBackup);
    });

    it("should go through GoToDashboard and back to WaitForAppAndVersion when the running app is not the dashboard", async () => {
      await start();

      await completeDeviceAction(ETHEREUM_APP);
      expect(actor.getSnapshot().value).toBe("GoToDashboard");

      await completeDeviceAction(undefined);
      expect(actor.getSnapshot().value).toBe("WaitingForAppAndVersion");

      await completeDeviceAction(DASHBOARD_APP);
      await completeDeviceAction([]);
      expect(actor.getSnapshot().output?.nextAction).toBe(PreChecksNextAction.CreateBackup);
    });

    it.each([
      ["CLA", "6e00"],
      ["INS", "6d00"],
    ] as const)(
      "should close the app and read the OS version again without waiting when an app rejects it as %s not supported",
      async (_, errorCode) => {
        responders.getOsVersion = () => {
          responders.getOsVersion = () => success(osVersion());
          return failure(new GlobalCommandError({ errorCode, message: "rejected by the app" }));
        };
        responders.getAppAndVersion = () => {
          responders.getAppAndVersion = () => success(DASHBOARD_APP);
          return success(ETHEREUM_APP);
        };
        await start();

        expect(actor.getSnapshot().value).toBe("CheckErrorCause");
        expect(deviceActionRuns).toHaveLength(1);

        await completeDeviceAction(undefined);
        expect(actor.getSnapshot().value).toBe("WaitingForAppAndVersion");

        await completeDeviceAction(DASHBOARD_APP);
        await completeDeviceAction([]);
        expect(actor.getSnapshot().output?.nextAction).toBe(PreChecksNextAction.CreateBackup);
        expect(getDeviceSessionState).not.toHaveBeenCalled();
      },
    );

    it("should emit UNEXPECTED_ERROR when the dashboard itself keeps rejecting the OS version read", async () => {
      responders.getOsVersion = () =>
        failure(new GlobalCommandError({ errorCode: "6d00", message: "rejected by the OS" }));

      await start();

      expect(actor.getSnapshot().value).toBe("UnrecoverableError");
      expect(lastSentStateType()).toBe(PreChecksStateType.UNEXPECTED_ERROR);
      expect(deviceActionRuns).toHaveLength(0);
    });

    it("should emit UNEXPECTED_ERROR when the app check fails twice with no explanation, even with the OS version read succeeding in between", async () => {
      const backendError = new Error("backend unavailable");
      await start();
      await failDeviceAction(backendError);
      await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
      await settle();
      expect(actor.getSnapshot().value).toBe("WaitingForAppAndVersion");

      await failDeviceAction(backendError);
      await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("UnrecoverableError");
      expect(lastSentStateType()).toBe(PreChecksStateType.UNEXPECTED_ERROR);
      expect(deviceActionRuns).toHaveLength(2);
    });

    it("should resolve PerformOsUpdates when the device is in bootloader mode even without a pending update", async () => {
      responders.getOsVersion = () => success(osVersion({ isBootloader: true }));

      await start({ osUpdates: [] });

      expect(actor.getSnapshot().output?.nextAction).toBe(PreChecksNextAction.PerformOsUpdates);
      expect(getBackup).not.toHaveBeenCalled();
    });

    it("should resolve PerformOsUpdates when the device is in OSU mode even without a pending update", async () => {
      responders.getOsVersion = () => success(osVersion({ isOsu: true }));

      await start({ osUpdates: [] });

      expect(actor.getSnapshot().output?.nextAction).toBe(PreChecksNextAction.PerformOsUpdates);
      expect(getBackup).not.toHaveBeenCalled();
    });

    it("should resolve CreateBackup without reading the battery when the device model has none", async () => {
      await start({
        connectedDevice: { ...CONNECTED_DEVICE, modelId: DeviceModelId.NANO_SP },
      });

      await completeDeviceAction(DASHBOARD_APP);
      await completeDeviceAction([]);

      expect(actor.getSnapshot().output?.nextAction).toBe(PreChecksNextAction.CreateBackup);
      expect(batteryCommandCalls()).toHaveLength(0);
    });

    it("should resolve RestoreBackup when there is no update to perform and a backup exists", async () => {
      getBackup.mockResolvedValue(A_BACKUP);
      await start({ osUpdates: [] });

      await completeDeviceAction(DASHBOARD_APP);

      expect(actor.getSnapshot().output?.nextAction).toBe(PreChecksNextAction.RestoreBackup);
      expect(getBackup).toHaveBeenCalledWith(DeviceModelId.STAX);
    });

    it("should resolve Completed when there is no update to perform and no backup exists", async () => {
      await start({ osUpdates: [] });

      await completeDeviceAction(DASHBOARD_APP);

      expect(actor.getSnapshot().output?.nextAction).toBe(PreChecksNextAction.Completed);
    });

    it("should emit DEVICE_LOCKED only once while consecutive snapshots require unlocking", async () => {
      await start();

      await emitPending(UserInteractionRequired.UnlockDevice);
      await emitPending(UserInteractionRequired.UnlockDevice);
      await emitPending(UserInteractionRequired.UnlockDevice);

      expect(sentStatesOfType(PreChecksStateType.DEVICE_LOCKED)).toHaveLength(1);
      expect(lastSentStateType()).toBe(PreChecksStateType.DEVICE_LOCKED);
    });

    it("should emit LOADING once the snapshot no longer requires unlocking", async () => {
      await start();

      await emitPending(UserInteractionRequired.UnlockDevice);
      await emitPending(UserInteractionRequired.None);

      expect(lastSentStateType()).toBe(PreChecksStateType.LOADING);
      expect(sentStatesOfType(PreChecksStateType.DEVICE_LOCKED)).toHaveLength(1);
    });

    it("should retry a battery read again when a successful read separates two unexplained failures", async () => {
      let isBackendDown = true;
      responders.getBatteryStatus = statusType => {
        if (isBackendDown) return failure(new Error("backend unavailable"));
        return success(
          statusType === BatteryStatusType.BATTERY_PERCENTAGE ? 10 : batteryFlags(NOT_CHARGING),
        );
      };
      await start();
      await completeDeviceAction(DASHBOARD_APP);
      await completeDeviceAction([]);

      isBackendDown = false;
      await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
      await settle();
      expect(actor.getSnapshot().value).toBe("AwaitingChargingMode");

      isBackendDown = true;
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();
      isBackendDown = false;
      await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("AwaitingChargingMode");
      expect(sentStatesOfType(PreChecksStateType.UNEXPECTED_ERROR)).toHaveLength(0);
    });

    it("should emit BATTERY_TOO_LOW only once while the percentage stays the same across polls", async () => {
      responders.getBatteryStatus = statusType =>
        success(
          statusType === BatteryStatusType.BATTERY_PERCENTAGE ? 10 : batteryFlags(NOT_CHARGING),
        );
      await start();
      await completeDeviceAction(DASHBOARD_APP);
      await completeDeviceAction([]);

      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();

      expect(batteryCommandCalls().length).toBeGreaterThan(2);
      expect(sentStatesOfType(PreChecksStateType.BATTERY_TOO_LOW)).toHaveLength(1);
    });

    it("should emit BATTERY_TOO_LOW again when the percentage changes between polls", async () => {
      let percentage = 10;
      responders.getBatteryStatus = statusType =>
        success(
          statusType === BatteryStatusType.BATTERY_PERCENTAGE
            ? percentage
            : batteryFlags(NOT_CHARGING),
        );
      await start();
      await completeDeviceAction(DASHBOARD_APP);
      await completeDeviceAction([]);

      percentage = 15;
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();

      expect(
        sentStatesOfType(PreChecksStateType.BATTERY_TOO_LOW).map(
          ({ currentPercentage }) => currentPercentage,
        ),
      ).toEqual([10, 15]);
    });

    it("should resolve CreateBackup when a battery poll reports the device is charging", async () => {
      let charging = NOT_CHARGING;
      responders.getBatteryStatus = statusType =>
        success(statusType === BatteryStatusType.BATTERY_PERCENTAGE ? 10 : batteryFlags(charging));
      await start();
      await completeDeviceAction(DASHBOARD_APP);
      await completeDeviceAction([]);
      expect(actor.getSnapshot().value).toBe("AwaitingChargingMode");

      charging = CHARGING_OVER_USB;
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();

      expect(actor.getSnapshot().output?.nextAction).toBe(PreChecksNextAction.CreateBackup);
    });

    it("should send STOP to the parent when cancel is called on the BATTERY_TOO_LOW state", async () => {
      responders.getBatteryStatus = statusType =>
        success(
          statusType === BatteryStatusType.BATTERY_PERCENTAGE ? 10 : batteryFlags(NOT_CHARGING),
        );
      await start();
      await completeDeviceAction(DASHBOARD_APP);
      await completeDeviceAction([]);

      sentStatesOfType(PreChecksStateType.BATTERY_TOO_LOW)[0].cancel();
      await settle();

      expect(parentEvents).toContainEqual({
        type: OsUpdatesOrchestratorStateMachineEventType.STOP,
      });
      expect(actor.getSnapshot().value).toBe("Canceled");
    });
  });

  describe("deprecated apps", () => {
    const reachDeprecatedAppsCheck = async (
      overrides: Partial<PreChecksStateMachineInput> = {},
    ) => {
      await start(overrides);
      await completeDeviceAction(DASHBOARD_APP);
    };

    it("should run the device action with the OS version reached at the end of the update path", async () => {
      await reachDeprecatedAppsCheck({
        osUpdates: [
          { finalFirmware: { version: "1.5.0", name: "1.5.0" } },
          { finalFirmware: { version: "1.8.0", name: "1.8.0-rc" } },
        ] as OsUpdate[],
      });

      expect(actor.getSnapshot().value).toBe("GetDeprecatedApps");
      expect(deviceActionRuns).toHaveLength(2);
      expect(latestRun().deviceAction.input).toEqual({
        unlockTimeout: 0,
        targetOsVersion: "1.8.0-rc",
      });
    });

    it("should not run the device action when there is no update to perform", async () => {
      await start({ osUpdates: [] });
      await completeDeviceAction(DASHBOARD_APP);

      expect(deviceActionRuns).toHaveLength(1);
    });

    it("should carry on to the battery check without a warning when no app is deprecated", async () => {
      await reachDeprecatedAppsCheck();

      await completeDeviceAction([]);

      expect(sentStateTypes()).not.toContain(PreChecksStateType.DEPRECATED_APPS_WARNING);
      expect(actor.getSnapshot().output).toEqual({
        nextAction: PreChecksNextAction.CreateBackup,
        deprecatedApps: [],
      });
    });

    it("should emit AWAITING_ALLOW_SECURE_CONNECTION while the device asks for the secure connection", async () => {
      await reachDeprecatedAppsCheck();

      await emitPending(UserInteractionRequired.AllowSecureConnection);

      expect(lastSentStateType()).toBe(PreChecksStateType.AWAITING_ALLOW_SECURE_CONNECTION);
    });

    it("should emit DEVICE_LOCKED while the device must be unlocked", async () => {
      await reachDeprecatedAppsCheck();

      await emitPending(UserInteractionRequired.UnlockDevice);

      expect(lastSentStateType()).toBe(PreChecksStateType.DEVICE_LOCKED);
    });

    it("should emit DEPRECATED_APPS_WARNING with the app names when some apps are deprecated", async () => {
      await reachDeprecatedAppsCheck();

      await completeDeviceAction(["Bitcoin Cash", "Zcash"]);

      expect(lastSentStateType()).toBe(PreChecksStateType.DEPRECATED_APPS_WARNING);
      expect(sentStatesOfType(PreChecksStateType.DEPRECATED_APPS_WARNING)[0].appNames).toEqual([
        "Bitcoin Cash",
        "Zcash",
      ]);
      expect(actor.getSnapshot().status).toBe("active");
    });

    it("should resolve CreateBackup with the deprecated apps once the user continues despite them", async () => {
      await reachDeprecatedAppsCheck();
      await completeDeviceAction(["Zcash"]);

      sentStatesOfType(PreChecksStateType.DEPRECATED_APPS_WARNING)[0].continue();
      await settle();

      expect(actor.getSnapshot().output).toEqual({
        nextAction: PreChecksNextAction.CreateBackup,
        deprecatedApps: ["Zcash"],
      });
    });

    it("should emit LOADING once the user continues, while the battery is read", async () => {
      responders.getBatteryStatus = () => new Promise(() => undefined);
      await reachDeprecatedAppsCheck();
      await completeDeviceAction(["Zcash"]);

      sentStatesOfType(PreChecksStateType.DEPRECATED_APPS_WARNING)[0].continue();
      await settle();

      expect(actor.getSnapshot().value).toBe("GetBatteryStatus");
      expect(lastSentStateType()).toBe(PreChecksStateType.LOADING);
    });

    it("should send STOP to the parent when the user cancels on the deprecated apps warning", async () => {
      await reachDeprecatedAppsCheck();
      await completeDeviceAction(["Zcash"]);

      sentStatesOfType(PreChecksStateType.DEPRECATED_APPS_WARNING)[0].cancel();
      await settle();

      expect(parentEvents).toContainEqual({
        type: OsUpdatesOrchestratorStateMachineEventType.STOP,
      });
    });

    describe("when the secure connection is refused", () => {
      const refuse = () => failDeviceAction(new RefusedByUserDAError());

      it("should emit ALLOW_SECURE_CONNECTION_REFUSED", async () => {
        await reachDeprecatedAppsCheck();

        await refuse();

        expect(actor.getSnapshot().value).toBe("AllowSecureConnectionRefused");
        expect(lastSentStateType()).toBe(PreChecksStateType.ALLOW_SECURE_CONNECTION_REFUSED);
      });

      it("should run the device action again on retry", async () => {
        await reachDeprecatedAppsCheck();
        await refuse();

        sentStatesOfType(PreChecksStateType.ALLOW_SECURE_CONNECTION_REFUSED)[0].retry();
        await settle();

        expect(actor.getSnapshot().value).toBe("GetDeprecatedApps");
        expect(deviceActionRuns).toHaveLength(3);
      });

      it("should send STOP to the parent on cancel", async () => {
        await reachDeprecatedAppsCheck();
        await refuse();

        sentStatesOfType(PreChecksStateType.ALLOW_SECURE_CONNECTION_REFUSED)[0].cancel();
        await settle();

        expect(parentEvents).toContainEqual({
          type: OsUpdatesOrchestratorStateMachineEventType.STOP,
        });
      });
    });

    it("should hand over to CheckErrorCause when the device action fails with another error", async () => {
      await reachDeprecatedAppsCheck();

      await failDeviceAction(new UnknownDAError("boom"));

      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
    });
  });

  describe("error", () => {
    it("should emit DEVICE_LOCKED and hand over to CheckErrorCause after a device-locked failure", async () => {
      responders.getAppAndVersion = () => failure(new DeviceLockedError());
      await start();

      await failDeviceAction(new DeviceLockedError());

      expect(lastSentStateType()).toBe(PreChecksStateType.DEVICE_LOCKED);
      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
    });

    it("should emit LOADING and resume at GetOsVersion once the device is unlocked", async () => {
      responders.getAppAndVersion = () => failure(new DeviceLockedError());
      await start();
      await failDeviceAction(new DeviceLockedError());

      stallNextOsVersion();
      responders.getAppAndVersion = () => success(DASHBOARD_APP);
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("GetOsVersion");
      expect(lastSentStateType()).toBe(PreChecksStateType.LOADING);
    });

    it("should resume at GetBatteryStatus when the device locked error came from that command", async () => {
      responders.getBatteryStatus = () => failure(new DeviceLockedError());
      responders.getAppAndVersion = () => failure(new DeviceLockedError());
      await start();
      await completeDeviceAction(DASHBOARD_APP);
      await completeDeviceAction([]);
      expect(actor.getSnapshot().value).toBe("CheckErrorCause");

      responders.getAppAndVersion = () => success(DASHBOARD_APP);
      responders.getBatteryStatus = statusType =>
        success(
          statusType === BatteryStatusType.BATTERY_PERCENTAGE ? 90 : batteryFlags(NOT_CHARGING),
        );
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();

      expect(actor.getSnapshot().output?.nextAction).toBe(PreChecksNextAction.CreateBackup);
      expect(deviceActionRuns).toHaveLength(2);
    });

    it("should emit UNEXPECTED_ERROR when a command fails with a generic error that is neither lock nor disconnect", async () => {
      responders.getOsVersion = () => failure(new UnknownDAError("boom"));
      responders.getAppAndVersion = () => failure(new UnknownDAError("boom"));

      await start();
      await emitSessionStatus(DeviceStatus.CONNECTED);

      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
      expect(lastSentStateType()).not.toBe(PreChecksStateType.UNEXPECTED_ERROR);

      await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
      await settle();

      expect(sessionStateUnsubscribe).toHaveBeenCalled();
      expect(actor.getSnapshot().value).toBe("UnrecoverableError");
      expect(lastSentStateType()).toBe(PreChecksStateType.UNEXPECTED_ERROR);
    });

    it("should emit UNEXPECTED_ERROR when a device action fails with a generic error that is neither lock nor disconnect", async () => {
      responders.getAppAndVersion = () => failure(new UnknownDAError("boom"));
      await start();

      await failDeviceAction(new UnknownDAError("boom"));
      await emitSessionStatus(DeviceStatus.CONNECTED);

      expect(actor.getSnapshot().value).toBe("CheckErrorCause");

      await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("UnrecoverableError");
      expect(lastSentStateType()).toBe(PreChecksStateType.UNEXPECTED_ERROR);
      expect(sentStatesOfType(PreChecksStateType.UNEXPECTED_ERROR)[0].error).toEqual(
        new UnknownDAError("boom"),
      );
    });

    it("should emit DEVICE_DISCONNECTED when a command fails with a disconnect tag", async () => {
      responders.getOsVersion = () => failure(new DeviceDisconnectedWhileSendingError());

      await start();

      expect(lastSentStateType()).toBe(PreChecksStateType.DEVICE_DISCONNECTED);
      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
    });

    it("should emit DEVICE_DISCONNECTED when a device action fails with a disconnect tag", async () => {
      await start();

      await failDeviceAction(new DeviceDisconnectedWhileSendingError());

      expect(lastSentStateType()).toBe(PreChecksStateType.DEVICE_DISCONNECTED);
      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
    });

    it("should keep the last sent state while the error cause is being identified", async () => {
      await start();

      await emitPending(UserInteractionRequired.UnlockDevice);
      expect(lastSentStateType()).toBe(PreChecksStateType.DEVICE_LOCKED);

      await failDeviceAction(new UnknownDAError("boom"));

      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
      expect(lastSentStateType()).toBe(PreChecksStateType.DEVICE_LOCKED);
    });

    it("should emit LOADING and resume at GetOsVersion when the settle timeout probe succeeds", async () => {
      await start();

      await failDeviceAction(new UnknownDAError("boom"));
      await emitSessionStatus(DeviceStatus.CONNECTED);
      stallNextOsVersion();
      await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("GetOsVersion");
      expect(lastSentStateType()).toBe(PreChecksStateType.LOADING);
    });

    it("should emit LOADING and resume at GetOsVersion once the device is reconnected", async () => {
      await start();
      await failDeviceAction(new UnknownDAError("boom"));
      await emitSessionStatus(DeviceStatus.NOT_CONNECTED);
      expect(lastSentStateType()).toBe(PreChecksStateType.DEVICE_DISCONNECTED);

      stallNextOsVersion();
      await deviceComesBack();

      expect(actor.getSnapshot().value).toBe("GetOsVersion");
      expect(lastSentStateType()).toBe(PreChecksStateType.LOADING);
    });

    it("should emit CONNECTION_TIMED_OUT and resume at GetOsVersion once restarted with the device back", async () => {
      await start();
      await failDeviceAction(new DeviceDisconnectedWhileSendingError());
      await jest.advanceTimersByTimeAsync(CONNECTION_TIMEOUT_MS);
      await settle();
      expect(lastSentStateType()).toBe(PreChecksStateType.CONNECTION_TIMED_OUT);

      stallNextOsVersion();
      await deviceComesBack();
      expect(actor.getSnapshot().value).toBe("CheckErrorCause");

      sentStatesOfType(PreChecksStateType.CONNECTION_TIMED_OUT)[0].retry();
      await settle();

      expect(actor.getSnapshot().value).toBe("GetOsVersion");
      expect(lastSentStateType()).toBe(PreChecksStateType.LOADING);
    });

    it("should stop the OS update when it is canceled after the connection timed out", async () => {
      await start();
      await failDeviceAction(new DeviceDisconnectedWhileSendingError());
      await jest.advanceTimersByTimeAsync(CONNECTION_TIMEOUT_MS);
      await settle();

      sentStatesOfType(PreChecksStateType.CONNECTION_TIMED_OUT)[0].cancel();
      await settle();

      expect(parentEvents).toContainEqual({
        type: OsUpdatesOrchestratorStateMachineEventType.STOP,
      });
      expect(actor.getSnapshot().value).toBe("Canceled");
    });

    it("should keep the original session id after reconnecting", async () => {
      await start();
      await failDeviceAction(new UnknownDAError("boom"));
      await emitSessionStatus(DeviceStatus.NOT_CONNECTED);

      await deviceComesBack();

      expect(actor.getSnapshot().context.connectedDevice.sessionId).toBe(SESSION_ID);
    });

    it("should emit UNEXPECTED_ERROR when reading the existing backup rejects", async () => {
      getBackup.mockRejectedValue(new Error("storage unavailable"));
      await start({ osUpdates: [] });

      await completeDeviceAction(DASHBOARD_APP);

      expect(actor.getSnapshot().value).toBe("UnrecoverableError");
      expect(lastSentStateType()).toBe(PreChecksStateType.UNEXPECTED_ERROR);
    });

    it("should send STOP to the parent when cancel is called on the UNEXPECTED_ERROR state", async () => {
      responders.getAppAndVersion = () => failure(new UnknownDAError("boom"));
      await start();
      await failDeviceAction(new UnknownDAError("boom"));
      await emitSessionStatus(DeviceStatus.CONNECTED);
      await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
      await settle();

      sentStatesOfType(PreChecksStateType.UNEXPECTED_ERROR)[0].cancel();
      await settle();

      expect(parentEvents).toContainEqual({
        type: OsUpdatesOrchestratorStateMachineEventType.STOP,
      });
      expect(actor.getSnapshot().value).toBe("Canceled");
    });
  });
});
