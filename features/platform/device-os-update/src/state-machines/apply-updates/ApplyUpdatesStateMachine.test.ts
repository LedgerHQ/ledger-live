import {
  DeviceActionStatus,
  DeviceDisconnectedWhileSendingError,
  DeviceLockedError,
  DeviceModelId,
  DmkResultStatus,
  GetOsVersionCommand,
  GlobalCommandError,
  RefusedByUserDAError,
  UnknownDAError,
  UserInteractionRequired,
  type ConnectedDevice,
  type DeviceManagementKit,
  type DiscoveredDevice,
  type GetOsVersionResponse,
} from "@ledgerhq/device-management-kit";
import {
  type Backup,
  type FlashMcuDAInput,
  type InstallOsUpdateDAInput,
  type OsUpdate,
  type RestoreBackupDAOutput,
  RestoreBackupStatus,
} from "@ledgerhq/dmk-ledger-wallet";
import { Subject } from "rxjs";
import { createActor, fromCallback, type Actor, type AnyEventObject } from "xstate";
import { ApplyUpdatesStateType, type ApplyUpdatesState } from "../../types/ApplyUpdatesState";
import {
  OsUpdatesOrchestratorStateMachineEventType,
  type OsUpdatesOrchestratorStateMachineActorRef,
  type OsUpdatesOrchestratorStateMachineEvent,
} from "../orchestrator/types";
import {
  CONNECTION_TIMEOUT_MS,
  DEVICE_CALL_TIMEOUT_MS,
  POLL_INTERVAL_MS,
  SESSION_SETTLE_TIMEOUT_MS,
} from "../shared/constants";
import { RestoreBackupStepValue } from "../restore-backup/constants";
import { applyUpdatesStateMachine } from "./ApplyUpdatesStateMachine";
import {
  MCU_FLASH_TARGET,
  REBOOT_SETTLE_DELAY_MS,
  UPDATES_WEIGHT,
  MCU_FLASH_REBOOT_TIMEOUT_MS,
  WAIT_READY_TIMEOUT_MS,
} from "./constants";
import type { ApplyUpdatesStateMachineInput } from "./types";

const SESSION_ID = "session-id";
const DEVICE_ID = "device-id";
const REDISCOVERED_DEVICE_ID = "rediscovered-device-id";

const CONNECTED_DEVICE: ConnectedDevice = {
  id: DEVICE_ID,
  sessionId: SESSION_ID,
  modelId: DeviceModelId.STAX,
  transport: "USB",
} as ConnectedDevice;

/** Same model under a new uid, which is what a USB reboot leaves discovery with. */
const REDISCOVERED_DEVICE: DiscoveredDevice = {
  id: REDISCOVERED_DEVICE_ID,
  name: "",
  deviceModel: { id: REDISCOVERED_DEVICE_ID, model: DeviceModelId.STAX, name: "Stax" },
  transport: "USB",
} as DiscoveredDevice;

const DASHBOARD = { name: "BOLOS", version: "2.2.3" };
const ETHEREUM_APP = { name: "Ethereum", version: "1.10.4" };

const osUpdate = (overrides: Partial<OsUpdate> = {}): OsUpdate => ({
  osuFirmware: {
    id: 1,
    perso: "perso_11",
    hash: null,
    notes: null,
    firmware: "stax/2.3.0/fw_2.2.3/osu",
    firmwareKey: "stax/2.3.0/fw_2.2.3/osu_key",
    nextFinalFirmware: 2,
  },
  finalFirmware: {
    id: 2,
    perso: "perso_11",
    hash: null,
    name: "2.3.0",
    version: "2.3.0",
    bytes: null,
    firmware: null,
    firmwareKey: null,
    mcuVersions: [],
  },
  shouldFlashMcu: false,
  ...overrides,
});

/** Nothing left to install once the OSU firmware is in, the common single-hop update. */
const SIMPLE_UPDATE = osUpdate();

const UPDATE_WITH_FINAL_FIRMWARE = osUpdate({
  finalFirmware: {
    id: 2,
    perso: "perso_11",
    hash: null,
    name: "2.3.0",
    version: "2.3.0",
    bytes: null,
    firmware: "stax/2.3.0/fw_2.3.0",
    firmwareKey: "stax/2.3.0/fw_2.3.0_key",
    mcuVersions: [],
  },
});

const UPDATE_WITH_FLASH = osUpdate({ shouldFlashMcu: true });

const flashed = (target: "mcu" | "bootloader") => ({ target });

const osVersion = (overrides: Partial<GetOsVersionResponse> = {}): GetOsVersionResponse =>
  ({
    isBootloader: false,
    isOsu: false,
    seVersion: "2.2.3",
    ...overrides,
  }) as GetOsVersionResponse;

const ON_OS = osVersion();
const IN_BOOTLOADER = osVersion({ isBootloader: true });
const IN_OSU = osVersion({ isOsu: true });

const BACKUP: Backup = {
  languageId: undefined,
  installedApps: [{ appName: "Bitcoin", data: undefined }],
  clsHexImage: undefined,
  createdAt: new Date("2026-09-15T12:00:00.000Z"),
};

const RESTORE_RESULT = {
  restoreStatus: RestoreBackupStatus.FULL,
  restoredApps: [],
} as unknown as RestoreBackupDAOutput;

const success = (data: unknown) => ({ status: DmkResultStatus.Success, data });

type DeviceActionRun = {
  states: Subject<unknown>;
  cancel: jest.Mock;
};

describe("ApplyUpdatesStateMachine", () => {
  let deviceActionRuns: DeviceActionRun[];
  let sendCommand: jest.Mock;
  let osVersionQueue: GetOsVersionResponse[];
  let availableDevices$: Subject<DiscoveredDevice[]>;
  let getBackup: jest.Mock;
  let saveBackup: jest.Mock;
  let removeBackup: jest.Mock;
  let parentEvents: OsUpdatesOrchestratorStateMachineEvent[];
  let parentRef: OsUpdatesOrchestratorStateMachineActorRef;
  let dmk: DeviceManagementKit;
  let actor: Actor<typeof applyUpdatesStateMachine>;

  /** Flushes the microtask queue without firing any of the machine's delays. */
  const settle = async () => {
    for (let i = 0; i < 10; i++) {
      await jest.advanceTimersByTimeAsync(0);
    }
  };

  /** What the next `GetOsVersion` answers, the last value staying in place once the queue is dry. */
  const nextOsVersion = (...responses: GetOsVersionResponse[]) => {
    osVersionQueue = responses;
  };

  const start = (overrides: Partial<ApplyUpdatesStateMachineInput> = {}) => {
    actor = createActor(applyUpdatesStateMachine, {
      input: {
        dmk,
        connectedDevice: CONNECTED_DEVICE,
        osUpdates: [SIMPLE_UPDATE],
        storage: { getBackup, saveBackup, removeBackup },
        parentRef,
        ...overrides,
      },
    });
    actor.start();
    return settle();
  };

  const latestRun = () => deviceActionRuns[deviceActionRuns.length - 1];

  const latestDeviceActionInput = <TInput>(): TInput => {
    const calls = (dmk.executeDeviceAction as jest.Mock).mock.calls;
    const [{ deviceAction }] = calls[calls.length - 1];
    return (deviceAction as { input: TInput }).input;
  };

  const emitPending = async (intermediateValue: unknown) => {
    latestRun().states.next({
      status: DeviceActionStatus.Pending,
      intermediateValue,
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

  /**
   * Waits out the reboot the way the machine does: settle, rediscover the device under a new uid,
   * reconnect under the same session id, then one successful read.
   */
  const completeWaitForDeviceReady = async () => {
    await jest.advanceTimersByTimeAsync(REBOOT_SETTLE_DELAY_MS);
    await settle();
    availableDevices$.next([REDISCOVERED_DEVICE]);
    await settle();
  };

  /**
   * Gets a device running an OS to the install: the machine reads the OS version first, and only
   * then checks the dashboard. A device in bootloader or OSU mode branches off before that, so it
   * starts with `start` alone.
   */
  const reachUpdateStart = async (input: Partial<ApplyUpdatesStateMachineInput> = {}) => {
    await start(input);
    await completeDeviceAction(DASHBOARD);
  };

  const sentStates = () =>
    parentEvents
      .filter(event => event.type === OsUpdatesOrchestratorStateMachineEventType.STATE_UPDATE)
      .map(event => event.state as ApplyUpdatesState);

  const sentStateTypes = () => sentStates().map(state => state.type);

  const lastSentStateType = () => {
    const types = sentStateTypes();
    return types[types.length - 1];
  };

  /** Where the restore step, which runs the tail of the update as a child, has got to. */
  const restoreChildState = () => actor.getSnapshot().children.restoreBackup?.getSnapshot().value;

  const sentStatesOfType = <TType extends ApplyUpdatesStateType>(type: TType) =>
    sentStates().filter((state): state is Extract<ApplyUpdatesState, { type: TType }> =>
      Boolean(state.type === type),
    );

  const hangOsVersionRead = () => {
    sendCommand.mockImplementation(async ({ command }) =>
      command instanceof GetOsVersionCommand ? new Promise(() => undefined) : success(DASHBOARD),
    );
  };

  const expectWaitResumedWithoutAnotherDeviceAction = async (
    waitState: string,
    timeoutMs: number,
  ) => {
    const runsBeforeRecovery = deviceActionRuns.length;
    hangOsVersionRead();

    await jest.advanceTimersByTimeAsync(timeoutMs);
    await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
    await settle();

    expect(actor.getSnapshot().value).toBe(waitState);
    expect(deviceActionRuns).toHaveLength(runsBeforeRecovery);
  };

  /** Times the wait out, then retries from the sheet: the wait starts over, nothing reinstalls. */
  const expectRebootTimedOutThenWaitedAgain = async (waitState: string) => {
    const runsBeforeTimeout = deviceActionRuns.length;
    hangOsVersionRead();

    await jest.advanceTimersByTimeAsync(MCU_FLASH_REBOOT_TIMEOUT_MS);
    await settle();

    expect(actor.getSnapshot().value).toBe("RebootTimedOut");
    expect(lastSentStateType()).toBe(ApplyUpdatesStateType.REBOOT_TIMED_OUT);

    sentStatesOfType(ApplyUpdatesStateType.REBOOT_TIMED_OUT)[0].retry();
    await settle();

    expect(actor.getSnapshot().value).toBe(waitState);
    expect(deviceActionRuns).toHaveLength(runsBeforeTimeout);
  };

  beforeEach(() => {
    jest.useFakeTimers();
    deviceActionRuns = [];
    osVersionQueue = [ON_OS];
    availableDevices$ = new Subject();
    sendCommand = jest.fn(async ({ command }) => {
      if (command instanceof GetOsVersionCommand) {
        return success(osVersionQueue.length > 1 ? osVersionQueue.shift() : osVersionQueue[0]);
      }
      return success(DASHBOARD);
    });
    getBackup = jest.fn(async () => undefined);
    saveBackup = jest.fn(async () => undefined);
    removeBackup = jest.fn(async () => undefined);
    parentEvents = [];
    const parentActor = createActor(
      fromCallback<AnyEventObject>(({ receive }) => {
        receive(event => parentEvents.push(event as OsUpdatesOrchestratorStateMachineEvent));
      }),
    );
    parentActor.start();
    parentRef = parentActor as unknown as OsUpdatesOrchestratorStateMachineActorRef;
    dmk = {
      executeDeviceAction: jest.fn(() => {
        const run: DeviceActionRun = {
          states: new Subject(),
          cancel: jest.fn(),
        };
        deviceActionRuns.push(run);
        return { observable: run.states.asObservable(), cancel: run.cancel };
      }),
      sendCommand,
      getDeviceSessionState: jest.fn(() => ({
        subscribe: () => ({ unsubscribe: jest.fn() }),
      })),
      listenToAvailableDevices: jest.fn(() => availableDevices$.asObservable()),
      connect: jest.fn(async () => SESSION_ID),
      disconnect: jest.fn(async () => undefined),
      stopDiscovering: jest.fn(async () => undefined),
      getConnectedDevice: jest.fn(() => ({
        ...CONNECTED_DEVICE,
        id: REDISCOVERED_DEVICE_ID,
      })),
    } as unknown as DeviceManagementKit;
  });

  afterEach(() => {
    actor?.stop();
    parentRef.stop?.();
    jest.useRealTimers();
  });

  describe("entry", () => {
    it("should go to the dashboard when the device is running an app", async () => {
      await start();

      await completeDeviceAction({ name: "Bitcoin", version: "2.1.0" });

      expect(actor.getSnapshot().value).toBe("GoToDashboard");
    });

    it("should check the app and version again once back on the dashboard", async () => {
      await start();
      await completeDeviceAction({ name: "Bitcoin", version: "2.1.0" });

      await completeDeviceAction(undefined);

      expect(actor.getSnapshot().value).toBe("WaitingForAppAndVersion");
    });

    it.each([
      ["CLA", "6e00"],
      ["INS", "6d00"],
    ] as const)(
      "should close the app and read the OS version again without waiting when an app rejects it as %s not supported",
      async (_, errorCode) => {
        sendCommand
          .mockResolvedValueOnce({
            status: DmkResultStatus.Error,
            error: new GlobalCommandError({ errorCode, message: "rejected by the app" }),
          })
          .mockResolvedValueOnce(success(ETHEREUM_APP));

        await start();

        expect(actor.getSnapshot().value).toBe("CheckErrorCause");
        expect(deviceActionRuns).toHaveLength(1);
        expect(dmk.getDeviceSessionState).not.toHaveBeenCalled();

        await completeDeviceAction(undefined);
        expect(actor.getSnapshot().value).toBe("WaitingForAppAndVersion");

        await completeDeviceAction(DASHBOARD);
        expect(actor.getSnapshot().value).toBe("InstallOsu");
      },
    );

    it("should install the OSU firmware when the device is on a regular OS", async () => {
      await reachUpdateStart();

      expect(actor.getSnapshot().value).toBe("InstallOsu");
      expect(latestDeviceActionInput<InstallOsUpdateDAInput>()).toEqual({
        osUpdate: SIMPLE_UPDATE,
        unlockTimeout: 0,
      });
    });

    it("should pass the unlock timeout down to the device actions", async () => {
      await reachUpdateStart({ unlockTimeout: 5_000 });

      expect(latestDeviceActionInput<InstallOsUpdateDAInput>()).toEqual({
        osUpdate: SIMPLE_UPDATE,
        unlockTimeout: 5_000,
      });
    });

    it("should resolve the update path when the device is left in OSU mode", async () => {
      nextOsVersion(IN_OSU);

      await start();

      expect(actor.getSnapshot().value).toBe("ResolveAfterOsu");
    });

    it("should install the final firmware straight after resolving from OSU mode", async () => {
      nextOsVersion(IN_OSU);
      await start();

      await completeDeviceAction([UPDATE_WITH_FINAL_FIRMWARE]);

      expect(actor.getSnapshot().value).toBe("InstallFinalFirmware");
    });

    // The bootloader answers no app and version at all, so the branch has to be picked before any
    // device action runs.
    it("should flash in recovery mode when the device is left in bootloader mode", async () => {
      nextOsVersion(IN_BOOTLOADER);

      await start();

      expect(actor.getSnapshot().value).toBe("FlashMcuRecovery");
      expect(latestDeviceActionInput<FlashMcuDAInput>()).toEqual({
        mode: "bootloaderRecovery",
      });
    });

    it("should hand a failed app and version check over to CheckErrorCause", async () => {
      await start();

      await failDeviceAction(new DeviceLockedError());

      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.DEVICE_LOCKED);
    });

    it("should read the OS version again once recovered from a failed app and version check", async () => {
      await start();
      await failDeviceAction(new DeviceLockedError());

      nextOsVersion(IN_BOOTLOADER);
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();

      // Reaching the bootloader branch is only possible through a second OS version read.
      expect(actor.getSnapshot().value).toBe("FlashMcuRecovery");
      expect(sentStateTypes()).toContain(ApplyUpdatesStateType.LOADING);
    });

    it("should hand a failed OS version read over to CheckErrorCause", async () => {
      sendCommand.mockResolvedValue({
        status: DmkResultStatus.Error,
        error: new DeviceLockedError(),
      });

      await start();

      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
    });
  });

  describe("install", () => {
    it("should wait for the device to come back once the OSU firmware is installed", async () => {
      await reachUpdateStart();

      await completeDeviceAction(undefined);

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterOsu");
    });

    it("should report AWAITING_UPDATE_COMPLETE once an OSU with nothing after it is installed", async () => {
      await reachUpdateStart();

      await completeDeviceAction(undefined);

      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.AWAITING_UPDATE_COMPLETE);
    });

    it("should not report AWAITING_UPDATE_COMPLETE after an OSU followed by a flash", async () => {
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });

      await completeDeviceAction(undefined);

      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.AWAITING_UPDATE_COMPLETE);
    });

    it("should not report AWAITING_UPDATE_COMPLETE after an OSU followed by a final firmware", async () => {
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FINAL_FIRMWARE] });

      await completeDeviceAction(undefined);

      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.AWAITING_UPDATE_COMPLETE);
    });

    it("should report AWAITING_UPDATE_COMPLETE once the final firmware is installed", async () => {
      nextOsVersion(ON_OS, IN_OSU);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FINAL_FIRMWARE] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();

      await completeDeviceAction(undefined);

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterFinalInstall");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.AWAITING_UPDATE_COMPLETE);
    });

    it("should complete the update once the rebooted device is back", async () => {
      await reachUpdateStart();
      await completeDeviceAction(undefined);

      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().status).toBe("done");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.UPDATES_APPLIED);
    });

    it("should install the final firmware when the update has one", async () => {
      nextOsVersion(ON_OS, IN_OSU);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FINAL_FIRMWARE] });
      await completeDeviceAction(undefined);

      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().value).toBe("InstallFinalFirmware");
      expect(latestDeviceActionInput<InstallOsUpdateDAInput>()).toEqual({
        osUpdate: UPDATE_WITH_FINAL_FIRMWARE,
        unlockTimeout: 0,
      });
    });

    it("should complete the update once the final firmware is installed", async () => {
      nextOsVersion(ON_OS, IN_OSU, ON_OS);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FINAL_FIRMWARE] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();

      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      expect(actor.getSnapshot().status).toBe("done");
    });

    it("should install the next update of the path", async () => {
      await reachUpdateStart({
        osUpdates: [SIMPLE_UPDATE, UPDATE_WITH_FINAL_FIRMWARE],
      });
      await completeDeviceAction(undefined);

      await completeWaitForDeviceReady();
      expect(actor.getSnapshot().value).toBe("InstallOsu");
      expect(latestDeviceActionInput<InstallOsUpdateDAInput>()).toEqual({
        osUpdate: UPDATE_WITH_FINAL_FIRMWARE,
        unlockTimeout: 0,
      });
    });
  });

  describe("flash", () => {
    it("should flash the MCU in update mode when the update asks for it", async () => {
      nextOsVersion(ON_OS, IN_BOOTLOADER);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });
      await completeDeviceAction(undefined);

      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().value).toBe("FlashMcu");
      expect(latestDeviceActionInput<FlashMcuDAInput>()).toEqual({
        mode: "osUpdate",
        finalFirmware: UPDATE_WITH_FLASH.finalFirmware,
      });
    });

    it("should flash again while the device keeps coming back in bootloader mode", async () => {
      nextOsVersion(ON_OS, IN_BOOTLOADER);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();

      await completeDeviceAction(flashed("bootloader"));
      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.AWAITING_UPDATE_COMPLETE);
      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().value).toBe("FlashMcu");
      expect(deviceActionRuns.filter(() => true)).toHaveLength(4);
    });

    it("should report AWAITING_UPDATE_COMPLETE once a flash with no final firmware after it is done", async () => {
      nextOsVersion(ON_OS, IN_BOOTLOADER);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();

      await completeDeviceAction(flashed(MCU_FLASH_TARGET));

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterFlash");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.AWAITING_UPDATE_COMPLETE);
    });

    it("should not report AWAITING_UPDATE_COMPLETE after a flash followed by a final firmware", async () => {
      nextOsVersion(ON_OS, IN_BOOTLOADER);
      await reachUpdateStart({
        osUpdates: [{ ...UPDATE_WITH_FINAL_FIRMWARE, shouldFlashMcu: true }],
      });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();

      await completeDeviceAction(flashed(MCU_FLASH_TARGET));

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterFlash");
      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.AWAITING_UPDATE_COMPLETE);
    });

    it("should leave the flash loop once the device is back on an OS", async () => {
      nextOsVersion(ON_OS, IN_BOOTLOADER, ON_OS);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();

      await completeDeviceAction(flashed(MCU_FLASH_TARGET));
      await completeWaitForDeviceReady();
      expect(actor.getSnapshot().status).toBe("done");
    });

    it("should resolve the update path once a recovery flash is over", async () => {
      nextOsVersion(IN_BOOTLOADER, ON_OS);
      await start();

      await completeDeviceAction(flashed(MCU_FLASH_TARGET));
      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().value).toBe("ResolveAfterFlash");
    });

    it("should complete after a recovery flash that leaves nothing to install", async () => {
      nextOsVersion(IN_BOOTLOADER, ON_OS);
      await start();
      await completeDeviceAction(flashed(MCU_FLASH_TARGET));
      await completeWaitForDeviceReady();

      await completeDeviceAction([]);
      expect(actor.getSnapshot().status).toBe("done");
    });

    it("should install the final firmware a recovery flash left pending in OSU mode", async () => {
      nextOsVersion(IN_BOOTLOADER, IN_OSU);
      await start();
      await completeDeviceAction(flashed(MCU_FLASH_TARGET));
      await completeWaitForDeviceReady();

      await completeDeviceAction([UPDATE_WITH_FINAL_FIRMWARE]);

      expect(actor.getSnapshot().value).toBe("InstallFinalFirmware");
      expect(latestDeviceActionInput<InstallOsUpdateDAInput>()).toEqual({
        osUpdate: UPDATE_WITH_FINAL_FIRMWARE,
        unlockTimeout: 0,
      });
    });

    it("should install the next update from its OSU firmware after the pending final firmware", async () => {
      nextOsVersion(IN_BOOTLOADER, IN_OSU, ON_OS);
      await start();
      await completeDeviceAction(flashed(MCU_FLASH_TARGET));
      await completeWaitForDeviceReady();
      await completeDeviceAction([UPDATE_WITH_FINAL_FIRMWARE, SIMPLE_UPDATE]);

      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().value).toBe("InstallOsu");
      expect(latestDeviceActionInput<InstallOsUpdateDAInput>()).toEqual({
        osUpdate: SIMPLE_UPDATE,
        unlockTimeout: 0,
      });
    });

    it("should install the first update of the path from its OSU firmware when the recovery flash leaves the device on an OS", async () => {
      nextOsVersion(IN_BOOTLOADER, ON_OS);
      await start();
      await completeDeviceAction(flashed(MCU_FLASH_TARGET));
      await completeWaitForDeviceReady();

      await completeDeviceAction([UPDATE_WITH_FINAL_FIRMWARE, SIMPLE_UPDATE]);

      expect(actor.getSnapshot().value).toBe("InstallOsu");
      expect(latestDeviceActionInput<InstallOsUpdateDAInput>()).toEqual({
        osUpdate: UPDATE_WITH_FINAL_FIRMWARE,
        unlockTimeout: 0,
      });
    });

    it("should count the first update of the path as the first when the recovery flash leaves the device on an OS", async () => {
      nextOsVersion(IN_BOOTLOADER, ON_OS);
      await start();
      await completeDeviceAction(flashed(MCU_FLASH_TARGET));
      await completeWaitForDeviceReady();
      await completeDeviceAction([UPDATE_WITH_FINAL_FIRMWARE, SIMPLE_UPDATE]);

      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        progress: 0.5,
      });

      const updating = sentStatesOfType(ApplyUpdatesStateType.UPDATING);
      expect(updating[updating.length - 1]).toMatchObject({ updateIndex: 1, updateCount: 2 });
    });

    it("should report AWAITING_UPDATE_COMPLETE once a recovery flash installs the MCU", async () => {
      nextOsVersion(IN_BOOTLOADER);
      await start();

      await completeDeviceAction(flashed(MCU_FLASH_TARGET));

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterRecoveryFlash");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.AWAITING_UPDATE_COMPLETE);
    });

    it("should not report AWAITING_UPDATE_COMPLETE after a recovery flash of the bootloader", async () => {
      nextOsVersion(IN_BOOTLOADER);
      await start();

      await completeDeviceAction(flashed("bootloader"));

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterRecoveryFlash");
      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.AWAITING_UPDATE_COMPLETE);
    });

    it("should keep flashing in recovery mode while the device stays in bootloader mode", async () => {
      nextOsVersion(IN_BOOTLOADER);
      await start();

      await completeDeviceAction(flashed("bootloader"));
      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().value).toBe("FlashMcuRecovery");
      expect(latestDeviceActionInput<FlashMcuDAInput>()).toEqual({
        mode: "bootloaderRecovery",
      });
    });
  });

  describe("progress", () => {
    it("should report the progress of the OSU install with the update counters", async () => {
      await reachUpdateStart({
        osUpdates: [SIMPLE_UPDATE, UPDATE_WITH_FINAL_FIRMWARE],
      });

      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        progress: 0.5,
      });

      expect(sentStatesOfType(ApplyUpdatesStateType.UPDATING)).toContainEqual({
        type: ApplyUpdatesStateType.UPDATING,
        progress: expect.any(Number),
        updateIndex: 1,
        updateCount: 2,
      });
    });

    it("should count the second update as the second of the path", async () => {
      await reachUpdateStart({
        osUpdates: [SIMPLE_UPDATE, UPDATE_WITH_FINAL_FIRMWARE],
      });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        progress: 0.5,
      });

      const updating = sentStatesOfType(ApplyUpdatesStateType.UPDATING);
      expect(updating[updating.length - 1].updateIndex).toBe(2);
    });

    it("should never move the progress backwards", async () => {
      await reachUpdateStart({
        osUpdates: [SIMPLE_UPDATE, UPDATE_WITH_FINAL_FIRMWARE],
      });

      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        progress: 0.8,
      });
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        progress: 0.1,
      });

      const progresses = sentStatesOfType(ApplyUpdatesStateType.UPDATING).map(
        state => state.progress,
      );
      expect(progresses).toEqual([...progresses].sort((a, b) => a - b));
    });

    it("should report the same progress only once", async () => {
      await reachUpdateStart();

      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        progress: 0.5,
      });
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        progress: 0.5,
      });

      const progresses = sentStatesOfType(ApplyUpdatesStateType.UPDATING).map(
        state => state.progress,
      );
      expect(new Set(progresses).size).toBe(progresses.length);
    });

    it("should fill the bar when an update is resumed from OSU mode", async () => {
      getBackup.mockResolvedValue(BACKUP);
      nextOsVersion(IN_OSU, ON_OS);
      await start();

      await completeDeviceAction([{ ...UPDATE_WITH_FINAL_FIRMWARE, shouldFlashMcu: true }]);
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        progress: 1,
      });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        step: RestoreBackupStepValue.UploadCustomLockScreen,
        progress: 1,
      });

      const restoring = sentStatesOfType(ApplyUpdatesStateType.RESTORING);
      expect(restoring[restoring.length - 1].progress).toBeCloseTo(1);
    });

    it("should fill the bar when the restore follows a recovery flash that leaves nothing to install", async () => {
      getBackup.mockResolvedValue(BACKUP);
      nextOsVersion(IN_BOOTLOADER, ON_OS);
      await start();
      await completeDeviceAction(flashed(MCU_FLASH_TARGET));
      await completeWaitForDeviceReady();
      await completeDeviceAction([]);

      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        step: RestoreBackupStepValue.UploadCustomLockScreen,
        progress: 1,
      });

      const restoring = sentStatesOfType(ApplyUpdatesStateType.RESTORING);
      expect(restoring[restoring.length - 1].progress).toBeCloseTo(1);
    });

    it("should report the restore progress once the updates are applied", async () => {
      getBackup.mockResolvedValue(BACKUP);
      await reachUpdateStart();
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        step: RestoreBackupStepValue.InstallOrUpdateApps,
        progress: 0.5,
      });

      expect(sentStatesOfType(ApplyUpdatesStateType.RESTORING)).toContainEqual({
        type: ApplyUpdatesStateType.RESTORING,
        progress: expect.any(Number),
      });
    });
  });

  describe("restart", () => {
    const lastProgressOf = (
      type: ApplyUpdatesStateType.UPDATING | ApplyUpdatesStateType.RESTORING,
    ) => {
      const states = sentStatesOfType(type);
      return states[states.length - 1].progress;
    };

    /** Reports the start of the running action, then gets it well past it. */
    const progressFromStartToPeak = async () => {
      await emitPending({ requiredUserInteraction: UserInteractionRequired.None, progress: 0 });
      const startProgress = lastProgressOf(ApplyUpdatesStateType.UPDATING);
      await emitPending({ requiredUserInteraction: UserInteractionRequired.None, progress: 0.8 });
      const peakProgress = lastProgressOf(ApplyUpdatesStateType.UPDATING);
      expect(peakProgress).toBeGreaterThan(startProgress);
      return startProgress;
    };

    const refuseInstall = async () => {
      await emitPending({ requiredUserInteraction: UserInteractionRequired.AllowInstallFirmware });
      await failDeviceAction(new RefusedByUserDAError());
    };

    it("should take the bar back to the start of the OSU install when it is retried", async () => {
      await reachUpdateStart({ osUpdates: [SIMPLE_UPDATE, SIMPLE_UPDATE] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      const startProgress = await progressFromStartToPeak();
      await refuseInstall();

      sentStatesOfType(ApplyUpdatesStateType.ALLOW_INSTALL_FIRMWARE_REFUSED)[0].retry();
      await settle();

      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.UPDATING);
      expect(lastProgressOf(ApplyUpdatesStateType.UPDATING)).toBe(startProgress);
    });

    it("should take the bar back to the start of the OSU install once recovered from a failure", async () => {
      await reachUpdateStart();
      const startProgress = await progressFromStartToPeak();

      await failDeviceAction(new DeviceLockedError());
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("InstallOsu");
      expect(lastProgressOf(ApplyUpdatesStateType.UPDATING)).toBe(startProgress);
    });

    it("should take the bar back to the start of the OSU install when restarted after a connection timeout", async () => {
      await reachUpdateStart();
      const startProgress = await progressFromStartToPeak();
      await failDeviceAction(new DeviceDisconnectedWhileSendingError());
      await jest.advanceTimersByTimeAsync(CONNECTION_TIMEOUT_MS);
      await settle();
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.CONNECTION_TIMED_OUT);

      availableDevices$.next([REDISCOVERED_DEVICE]);
      await settle();
      expect(actor.getSnapshot().value).toBe("CheckErrorCause");

      sentStatesOfType(ApplyUpdatesStateType.CONNECTION_TIMED_OUT)[0].retry();
      await settle();

      expect(actor.getSnapshot().value).toBe("InstallOsu");
      expect(lastProgressOf(ApplyUpdatesStateType.UPDATING)).toBe(startProgress);
    });

    it("should take the bar back to the start of the final firmware install when it is retried", async () => {
      nextOsVersion(ON_OS, IN_OSU);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FINAL_FIRMWARE] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      const startProgress = await progressFromStartToPeak();
      await refuseInstall();

      sentStatesOfType(ApplyUpdatesStateType.ALLOW_INSTALL_FIRMWARE_REFUSED)[0].retry();
      await settle();

      expect(actor.getSnapshot().value).toBe("InstallFinalFirmware");
      expect(lastProgressOf(ApplyUpdatesStateType.UPDATING)).toBe(startProgress);
    });

    it("should reconnect and flash again when the flash fails, without checking the error cause", async () => {
      nextOsVersion(ON_OS, IN_BOOTLOADER);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      const runsBeforeFailure = deviceActionRuns.length;

      await failDeviceAction(new DeviceDisconnectedWhileSendingError());

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterFlash");
      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.REBOOT_TIMED_OUT);

      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().value).toBe("FlashMcu");
      expect(deviceActionRuns).toHaveLength(runsBeforeFailure + 1);
    });

    it("should show the reboot timeout when the device does not come back from a failed flash", async () => {
      nextOsVersion(ON_OS, IN_BOOTLOADER);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await failDeviceAction(new DeviceDisconnectedWhileSendingError());

      await expectRebootTimedOutThenWaitedAgain("WaitForReadyAfterFlash");
    });

    it("should show the reboot timeout when the flash fails twice in a row", async () => {
      nextOsVersion(ON_OS, IN_BOOTLOADER);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await failDeviceAction(new DeviceDisconnectedWhileSendingError());
      await completeWaitForDeviceReady();

      await failDeviceAction(new DeviceDisconnectedWhileSendingError());

      expect(actor.getSnapshot().value).toBe("RebootTimedOut");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.REBOOT_TIMED_OUT);
    });

    it("should flash again on its own after a failure that follows a successful flash", async () => {
      nextOsVersion(ON_OS, IN_BOOTLOADER);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await failDeviceAction(new DeviceDisconnectedWhileSendingError());
      await completeWaitForDeviceReady();
      await completeDeviceAction(flashed("bootloader"));
      await completeWaitForDeviceReady();

      await failDeviceAction(new DeviceDisconnectedWhileSendingError());

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterFlash");
      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.REBOOT_TIMED_OUT);
    });

    it("should reconnect before flashing again from the start when continued after a failed flash", async () => {
      nextOsVersion(ON_OS, IN_BOOTLOADER);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await failDeviceAction(new DeviceDisconnectedWhileSendingError());
      await completeWaitForDeviceReady();
      const startProgress = await progressFromStartToPeak();
      await failDeviceAction(new DeviceDisconnectedWhileSendingError());
      const runsBeforeRetry = deviceActionRuns.length;

      sentStatesOfType(ApplyUpdatesStateType.REBOOT_TIMED_OUT)[0].retry();
      await settle();

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterFlash");
      expect(deviceActionRuns).toHaveLength(runsBeforeRetry);

      await completeWaitForDeviceReady();
      await emitPending({ requiredUserInteraction: UserInteractionRequired.None, progress: 0 });

      expect(actor.getSnapshot().value).toBe("FlashMcu");
      expect(lastProgressOf(ApplyUpdatesStateType.UPDATING)).toBe(startProgress);
    });

    it("should reconnect and flash again when the recovery flash fails", async () => {
      nextOsVersion(IN_BOOTLOADER);
      await start();

      await failDeviceAction(new DeviceDisconnectedWhileSendingError());

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterRecoveryFlash");
      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.REBOOT_TIMED_OUT);

      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().value).toBe("FlashMcuRecovery");
    });

    it("should reconnect before flashing again when continued after a recovery flash that failed twice", async () => {
      nextOsVersion(IN_BOOTLOADER);
      await start();
      await failDeviceAction(new DeviceDisconnectedWhileSendingError());
      await completeWaitForDeviceReady();

      await failDeviceAction(new DeviceDisconnectedWhileSendingError());

      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.REBOOT_TIMED_OUT);

      sentStatesOfType(ApplyUpdatesStateType.REBOOT_TIMED_OUT)[0].retry();
      await settle();

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterRecoveryFlash");

      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().value).toBe("FlashMcuRecovery");
    });

    it("should take the bar back to the start of the restore when it restarts", async () => {
      getBackup.mockResolvedValue(BACKUP);
      await reachUpdateStart();
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        step: RestoreBackupStepValue.InstallOrUpdateApps,
        progress: 0.5,
      });
      const peakProgress = lastProgressOf(ApplyUpdatesStateType.RESTORING);

      await failDeviceAction(new DeviceLockedError());
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.None,
        step: RestoreBackupStepValue.InstallLanguagePackage,
        progress: 0,
      });

      expect(lastProgressOf(ApplyUpdatesStateType.RESTORING)).toBeLessThan(peakProgress);
      expect(lastProgressOf(ApplyUpdatesStateType.RESTORING)).toBeCloseTo(UPDATES_WEIGHT);
    });
  });

  describe("interactions", () => {
    it("should emit DEVICE_LOCKED while an install waits for an unlock", async () => {
      await reachUpdateStart();

      await emitPending({
        requiredUserInteraction: UserInteractionRequired.UnlockDevice,
      });

      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.DEVICE_LOCKED);
    });

    it("should emit AWAITING_ALLOW_INSTALL_FIRMWARE while an install waits for approval", async () => {
      await reachUpdateStart();

      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowInstallFirmware,
      });

      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.AWAITING_ALLOW_INSTALL_FIRMWARE);
    });

    it("should emit AWAITING_GRANT_CONSENT while the restore waits for the user's consent", async () => {
      getBackup.mockResolvedValue(BACKUP);
      await reachUpdateStart();
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.GrantConsent,
        step: RestoreBackupStepValue.RequestMasterConsent,
      });

      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.AWAITING_GRANT_CONSENT);
    });

    it("should emit AWAITING_CONFIRM_LOAD_IMAGE while the restore uploads the lock screen", async () => {
      getBackup.mockResolvedValue(BACKUP);
      await reachUpdateStart();
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.ConfirmLoadImage,
        step: RestoreBackupStepValue.UploadCustomLockScreen,
      });

      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.AWAITING_CONFIRM_LOAD_IMAGE);
    });
  });

  describe("restore", () => {
    it("should restore the backup the device has", async () => {
      getBackup.mockResolvedValue(BACKUP);
      await reachUpdateStart();
      await completeDeviceAction(undefined);

      await completeWaitForDeviceReady();

      expect(getBackup).toHaveBeenCalledWith(DeviceModelId.STAX);
      expect(actor.getSnapshot().value).toBe("RestoreBackup");
    });

    it("should drop the restored backup so a later run does not restore it again", async () => {
      getBackup.mockResolvedValue(BACKUP);
      await reachUpdateStart();
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await completeDeviceAction(RESTORE_RESULT);

      expect(removeBackup).toHaveBeenCalledWith(DeviceModelId.STAX);
      expect(actor.getSnapshot().status).toBe("done");
    });

    it("should report the restore result once the updates are applied", async () => {
      getBackup.mockResolvedValue(BACKUP);
      await reachUpdateStart();
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await completeDeviceAction(RESTORE_RESULT);

      expect(sentStatesOfType(ApplyUpdatesStateType.UPDATES_APPLIED)[0].restoreResult).toEqual(
        RESTORE_RESULT,
      );
    });

    it("should report the OS version the device runs once the updates are applied", async () => {
      nextOsVersion(ON_OS, osVersion({ seVersion: "2.3.0" }));
      await reachUpdateStart();
      await completeDeviceAction(undefined);

      await completeWaitForDeviceReady();

      expect(sentStatesOfType(ApplyUpdatesStateType.UPDATES_APPLIED)[0].osVersion).toBe("2.3.0");
    });

    it("should report no restore result when the device had no backup", async () => {
      await reachUpdateStart();
      await completeDeviceAction(undefined);

      await completeWaitForDeviceReady();
      expect(
        sentStatesOfType(ApplyUpdatesStateType.UPDATES_APPLIED)[0].restoreResult,
      ).toBeUndefined();
    });

    it("should still complete when dropping the restored backup rejects", async () => {
      getBackup.mockResolvedValue(BACKUP);
      removeBackup.mockRejectedValue(new Error("storage unavailable"));
      await reachUpdateStart();
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await completeDeviceAction(RESTORE_RESULT);

      expect(actor.getSnapshot().status).toBe("done");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.UPDATES_APPLIED);
    });

    it("should emit UNEXPECTED_ERROR when reading the backup rejects", async () => {
      getBackup.mockRejectedValue(new Error("storage unavailable"));
      await reachUpdateStart();
      await completeDeviceAction(undefined);

      await completeWaitForDeviceReady();
      expect(restoreChildState()).toBe("UnrecoverableError");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.UNEXPECTED_ERROR);
    });

    it("should hand any other restore failure over to CheckErrorCause", async () => {
      getBackup.mockResolvedValue(BACKUP);
      await reachUpdateStart();
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await failDeviceAction(new DeviceLockedError());

      expect(restoreChildState()).toBe("CheckErrorCause");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.DEVICE_LOCKED);
    });
  });

  describe("error", () => {
    it("should emit ALLOW_INSTALL_FIRMWARE_REFUSED when the user refuses the install", async () => {
      await reachUpdateStart();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowInstallFirmware,
      });

      await failDeviceAction(new RefusedByUserDAError());

      expect(actor.getSnapshot().value).toBe("AllowInstallFirmwareRefused");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.ALLOW_INSTALL_FIRMWARE_REFUSED);
      const [refused] = sentStatesOfType(ApplyUpdatesStateType.ALLOW_INSTALL_FIRMWARE_REFUSED);
      expect(refused.error).toEqual(new RefusedByUserDAError());
      expect(refused.retry).toEqual(expect.any(Function));
    });

    it("should install the OSU firmware again when retry is called after the install was refused", async () => {
      await reachUpdateStart();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowInstallFirmware,
      });
      await failDeviceAction(new RefusedByUserDAError());

      sentStatesOfType(ApplyUpdatesStateType.ALLOW_INSTALL_FIRMWARE_REFUSED)[0].retry();
      await settle();

      expect(actor.getSnapshot().value).toBe("InstallOsu");
    });

    it("should install the final firmware again when retry is called after its install was refused", async () => {
      nextOsVersion(ON_OS, IN_OSU);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FINAL_FIRMWARE] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowInstallFirmware,
      });
      await failDeviceAction(new RefusedByUserDAError());

      sentStatesOfType(ApplyUpdatesStateType.ALLOW_INSTALL_FIRMWARE_REFUSED)[0].retry();
      await settle();

      expect(actor.getSnapshot().value).toBe("InstallFinalFirmware");
    });

    it("should emit ALLOW_INSTALL_FIRMWARE_REFUSED again when the install is refused after a retry", async () => {
      await reachUpdateStart();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowInstallFirmware,
      });
      await failDeviceAction(new RefusedByUserDAError());
      sentStatesOfType(ApplyUpdatesStateType.ALLOW_INSTALL_FIRMWARE_REFUSED)[0].retry();
      await settle();

      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowInstallFirmware,
      });
      await failDeviceAction(new RefusedByUserDAError());

      expect(actor.getSnapshot().value).toBe("AllowInstallFirmwareRefused");
      expect(sentStatesOfType(ApplyUpdatesStateType.ALLOW_INSTALL_FIRMWARE_REFUSED)).toHaveLength(
        2,
      );
    });

    it("should hand a failure during the install prompt over to CheckErrorCause", async () => {
      await reachUpdateStart();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowInstallFirmware,
      });

      await failDeviceAction(new DeviceLockedError());

      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
    });

    it("should hand a failure during the final firmware prompt over to CheckErrorCause", async () => {
      nextOsVersion(ON_OS, IN_OSU);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FINAL_FIRMWARE] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowInstallFirmware,
      });

      await failDeviceAction(new DeviceLockedError());

      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
    });

    it("should send STOP to the parent when cancel is called after the install was refused", async () => {
      await reachUpdateStart();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowInstallFirmware,
      });
      await failDeviceAction(new RefusedByUserDAError());

      sentStatesOfType(ApplyUpdatesStateType.ALLOW_INSTALL_FIRMWARE_REFUSED)[0].cancel();
      await settle();

      expect(parentEvents).toContainEqual({
        type: OsUpdatesOrchestratorStateMachineEventType.STOP,
      });
      expect(actor.getSnapshot().value).toBe("Canceled");
    });

    it("should emit ALLOW_SECURE_CONNECTION_REFUSED when the user refuses the secure connection", async () => {
      await reachUpdateStart();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowSecureConnection,
      });

      await failDeviceAction(new RefusedByUserDAError());

      expect(actor.getSnapshot().value).toBe("AllowSecureConnectionRefused");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.ALLOW_SECURE_CONNECTION_REFUSED);
    });

    it("should install the OSU firmware again when retry is called after a refused secure connection", async () => {
      await reachUpdateStart();
      await emitPending({
        requiredUserInteraction: UserInteractionRequired.AllowSecureConnection,
      });
      await failDeviceAction(new RefusedByUserDAError());

      sentStatesOfType(ApplyUpdatesStateType.ALLOW_SECURE_CONNECTION_REFUSED)[0].retry();
      await settle();

      expect(actor.getSnapshot().value).toBe("InstallOsu");
    });

    it("should read the OS version again once recovered from a failed OS version read", async () => {
      let readFails = true;
      sendCommand.mockImplementation(async ({ command }) => {
        if (!(command instanceof GetOsVersionCommand)) {
          return success(DASHBOARD);
        }
        return readFails
          ? { status: DmkResultStatus.Error, error: new DeviceLockedError() }
          : success(IN_BOOTLOADER);
      });
      await start();

      readFails = false;
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();

      // Reaching the bootloader branch is only possible through a second OS version read.
      expect(actor.getSnapshot().value).toBe("FlashMcuRecovery");
      expect(sentStateTypes()).toContain(ApplyUpdatesStateType.LOADING);
    });

    it("should install the OSU firmware again once recovered from a failed install", async () => {
      await reachUpdateStart();

      await failDeviceAction(new DeviceLockedError());
      await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("InstallOsu");
      expect(sentStateTypes()).toContain(ApplyUpdatesStateType.LOADING);
    });

    it("should emit UNEXPECTED_ERROR when an install fails with an unrecoverable error", async () => {
      await reachUpdateStart();

      sendCommand.mockResolvedValue({
        status: DmkResultStatus.Error,
        error: new UnknownDAError("boom"),
      });
      await failDeviceAction(new UnknownDAError("boom"));
      await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("UnrecoverableError");
      expect(lastSentStateType()).toBe(ApplyUpdatesStateType.UNEXPECTED_ERROR);
      expect(sentStatesOfType(ApplyUpdatesStateType.UNEXPECTED_ERROR)[0].error).toEqual(
        new UnknownDAError("boom"),
      );
    });

    it("should send STOP to the parent when cancel is called on the UNEXPECTED_ERROR state", async () => {
      await reachUpdateStart();
      sendCommand.mockResolvedValue({
        status: DmkResultStatus.Error,
        error: new UnknownDAError("boom"),
      });
      await failDeviceAction(new UnknownDAError("boom"));
      await jest.advanceTimersByTimeAsync(SESSION_SETTLE_TIMEOUT_MS);
      await settle();

      sentStatesOfType(ApplyUpdatesStateType.UNEXPECTED_ERROR)[0].cancel();
      await settle();

      expect(parentEvents).toContainEqual({
        type: OsUpdatesOrchestratorStateMachineEventType.STOP,
      });
      expect(actor.getSnapshot().value).toBe("Canceled");
    });

    it("should give up on a device that never comes back from an install", async () => {
      await reachUpdateStart();
      sendCommand.mockImplementation(async ({ command }) =>
        command instanceof GetOsVersionCommand ? new Promise(() => undefined) : success(DASHBOARD),
      );

      await completeDeviceAction(undefined);
      await jest.advanceTimersByTimeAsync(WAIT_READY_TIMEOUT_MS);

      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
    });

    it("should wait for the device again once it comes back after an install, without installing again", async () => {
      await reachUpdateStart();
      await completeDeviceAction(undefined);

      await expectWaitResumedWithoutAnotherDeviceAction(
        "WaitForReadyAfterOsu",
        WAIT_READY_TIMEOUT_MS,
      );
    });

    it("should not show the reboot timeout after an install that has no MCU to flash", async () => {
      await reachUpdateStart();
      await completeDeviceAction(undefined);
      hangOsVersionRead();

      await jest.advanceTimersByTimeAsync(MCU_FLASH_REBOOT_TIMEOUT_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterOsu");
      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.REBOOT_TIMED_OUT);
    });

    it("should show the reboot timeout when the device does not come back from an install with an MCU to flash", async () => {
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FLASH] });
      await completeDeviceAction(undefined);

      await expectRebootTimedOutThenWaitedAgain("WaitForReadyAfterOsu");
    });

    it("should wait for the device again once it comes back after the final firmware, without installing again", async () => {
      nextOsVersion(ON_OS, IN_OSU);
      await reachUpdateStart({ osUpdates: [UPDATE_WITH_FINAL_FIRMWARE] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await completeDeviceAction(undefined);

      await expectWaitResumedWithoutAnotherDeviceAction(
        "WaitForReadyAfterFinalInstall",
        WAIT_READY_TIMEOUT_MS,
      );
    });

    const reachWaitAfterFlash = async (
      update: OsUpdate,
      target: "mcu" | "bootloader",
    ): Promise<void> => {
      nextOsVersion(ON_OS, IN_BOOTLOADER);
      await reachUpdateStart({ osUpdates: [update] });
      await completeDeviceAction(undefined);
      await completeWaitForDeviceReady();
      await completeDeviceAction(flashed(target));
    };

    it("should show the reboot timeout when the device does not come back from a bootloader flash", async () => {
      await reachWaitAfterFlash(UPDATE_WITH_FLASH, "bootloader");

      await expectRebootTimedOutThenWaitedAgain("WaitForReadyAfterFlash");
    });

    it("should not show the reboot timeout after an MCU flash", async () => {
      await reachWaitAfterFlash(UPDATE_WITH_FLASH, MCU_FLASH_TARGET);
      hangOsVersionRead();

      await jest.advanceTimersByTimeAsync(MCU_FLASH_REBOOT_TIMEOUT_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterFlash");
      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.REBOOT_TIMED_OUT);

      await jest.advanceTimersByTimeAsync(WAIT_READY_TIMEOUT_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("CheckErrorCause");
    });

    it("should show the reboot timeout when the device does not come back from a recovery flash", async () => {
      nextOsVersion(IN_BOOTLOADER);
      await start();
      await completeDeviceAction(flashed("bootloader"));

      await expectRebootTimedOutThenWaitedAgain("WaitForReadyAfterRecoveryFlash");
    });

    it("should not show the reboot timeout after a recovery MCU flash", async () => {
      nextOsVersion(IN_BOOTLOADER);
      await start();
      await completeDeviceAction(flashed(MCU_FLASH_TARGET));
      hangOsVersionRead();

      await jest.advanceTimersByTimeAsync(MCU_FLASH_REBOOT_TIMEOUT_MS);
      await settle();

      expect(actor.getSnapshot().value).toBe("WaitForReadyAfterRecoveryFlash");
      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.REBOOT_TIMED_OUT);
    });

    const reachRebootTimedOutAfterFlash = async () => {
      await reachWaitAfterFlash(UPDATE_WITH_FLASH, "bootloader");
      hangOsVersionRead();
      await jest.advanceTimersByTimeAsync(MCU_FLASH_REBOOT_TIMEOUT_MS);
      await settle();
    };

    it("should continue the flash loop once the device comes back after a reboot timeout", async () => {
      await reachRebootTimedOutAfterFlash();
      sentStatesOfType(ApplyUpdatesStateType.REBOOT_TIMED_OUT)[0].retry();
      await settle();

      sendCommand.mockImplementation(async ({ command }) =>
        command instanceof GetOsVersionCommand ? success(IN_BOOTLOADER) : success(DASHBOARD),
      );
      await completeWaitForDeviceReady();

      expect(actor.getSnapshot().value).toBe("FlashMcu");
    });

    it("should still find the device before the reboot timeout when the disconnection never confirms", async () => {
      await reachWaitAfterFlash(UPDATE_WITH_FLASH, "bootloader");
      jest.mocked(dmk.disconnect).mockImplementation(() => new Promise(() => undefined));
      sendCommand.mockImplementation(async ({ command }) =>
        command instanceof GetOsVersionCommand ? success(IN_BOOTLOADER) : success(DASHBOARD),
      );

      await jest.advanceTimersByTimeAsync(REBOOT_SETTLE_DELAY_MS + DEVICE_CALL_TIMEOUT_MS);
      await settle();
      availableDevices$.next([REDISCOVERED_DEVICE]);
      await settle();

      expect(actor.getSnapshot().value).toBe("FlashMcu");
      expect(sentStateTypes()).not.toContain(ApplyUpdatesStateType.REBOOT_TIMED_OUT);
    });

    it("should send STOP to the parent when cancel is called on the REBOOT_TIMED_OUT state", async () => {
      await reachRebootTimedOutAfterFlash();

      sentStatesOfType(ApplyUpdatesStateType.REBOOT_TIMED_OUT)[0].cancel();
      await settle();

      expect(parentEvents).toContainEqual({
        type: OsUpdatesOrchestratorStateMachineEventType.STOP,
      });
      expect(actor.getSnapshot().value).toBe("Canceled");
    });
  });
});
