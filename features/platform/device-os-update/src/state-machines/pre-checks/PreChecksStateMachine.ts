import {
  BatteryStatusType,
  type DeviceModelId,
  DeviceSessionId,
  GetBatteryStatusCommand,
  GetOsVersionCommand,
  GoToDashboardDeviceAction,
  isDashboardName,
  isSuccessCommandResult,
  UserInteractionRequired,
  WaitForAppAndVersionDeviceAction,
  type DeviceManagementKit,
  type GetOsVersionResponse,
  type GoToDashboardDAInput,
  type WaitForAppAndVersionDAInput,
} from "@ledgerhq/device-management-kit";
import {
  GetDeprecatedAppsDeviceAction,
  type GetDeprecatedAppsDAInput,
} from "@ledgerhq/dmk-ledger-wallet";
import { log } from "@ledgerhq/logs";
import { assign, enqueueActions, fromPromise, sendTo, setup } from "xstate";
import { createDeviceActionStateMachine } from "@features/platform-device-kit";
import type { DeviceBackup } from "@domain/entity-device-os-update";
import type { DeviceBackupStorage } from "../../types/DeviceBackupStorage";
import { PreChecksStateType, type PreChecksState } from "../../types/PreChecksState";
import { OsUpdatesOrchestratorStateMachineEventType } from "../orchestrator/types";
import { checkErrorCauseStateMachine } from "../shared/checkErrorCauseStateMachine";
import { POLL_INTERVAL_MS } from "../shared/constants";
import { isAllowSecureConnectionRefusedError } from "../shared/utils/isPromptRefusedError";
import { DeviceSituationEventType, isRecovered } from "../shared/types";
import {
  hasUnexplainedRecoveryAfter,
  isRepeatedUnexplainedRecovery,
} from "../shared/utils/unexplainedRecovery";
import {
  CHARGING_MODE_NONE,
  DEVICE_MODELS_WITH_BATTERY,
  MIN_BATTERY_PERCENTAGE,
} from "./constants";
import {
  PreChecksNextAction,
  PreChecksStateMachineEventType,
  PreChecksStateMachineLastAction,
  type BatteryStatus,
  type PreChecksStateMachineContext,
  type PreChecksStateMachineEvent,
  type PreChecksStateMachineInput,
  type PreChecksStateMachineOutput,
} from "./types";
import { asBatteryPercentage } from "./utils/asBatteryPercentage";
import { asBatteryFlags } from "./utils/asBatteryFlags";
import { isSameState } from "./utils/isSameState";
import { resumeTarget } from "./utils/resumeTarget";
import { toPreChecksState } from "./utils/toPreChecksState";

const LOG_TYPE = "OsUpdatesPreChecks";

export const preChecksStateMachine = setup({
  types: {
    input: {} as PreChecksStateMachineInput,
    context: {} as PreChecksStateMachineContext,
    events: {} as PreChecksStateMachineEvent,
    output: {} as PreChecksStateMachineOutput,
  },
  actors: {
    waitForAppAndVersion: createDeviceActionStateMachine({
      createDeviceAction: (input: WaitForAppAndVersionDAInput) =>
        new WaitForAppAndVersionDeviceAction({ input }),
    }),
    goToDashboard: createDeviceActionStateMachine({
      createDeviceAction: (input: GoToDashboardDAInput) => new GoToDashboardDeviceAction({ input }),
    }),
    getDeprecatedApps: createDeviceActionStateMachine({
      createDeviceAction: (input: GetDeprecatedAppsDAInput) =>
        new GetDeprecatedAppsDeviceAction({ input }),
    }),
    getOsVersion: fromPromise(
      async ({
        input,
      }: {
        input: { dmk: DeviceManagementKit; sessionId: DeviceSessionId };
      }): Promise<GetOsVersionResponse> => {
        const result = await input.dmk.sendCommand({
          sessionId: input.sessionId,
          command: new GetOsVersionCommand(),
        });
        if (!isSuccessCommandResult(result)) {
          throw result.error;
        }
        return result.data;
      },
    ),
    getBatteryStatus: fromPromise(
      async ({
        input,
      }: {
        input: { dmk: DeviceManagementKit; sessionId: DeviceSessionId };
      }): Promise<BatteryStatus> => {
        const percentageResult = await input.dmk.sendCommand({
          sessionId: input.sessionId,
          command: new GetBatteryStatusCommand({
            statusType: BatteryStatusType.BATTERY_PERCENTAGE,
          }),
        });
        if (!isSuccessCommandResult(percentageResult)) {
          throw percentageResult.error;
        }
        const flagsResult = await input.dmk.sendCommand({
          sessionId: input.sessionId,
          command: new GetBatteryStatusCommand({
            statusType: BatteryStatusType.BATTERY_FLAGS,
          }),
        });
        if (!isSuccessCommandResult(flagsResult)) {
          throw flagsResult.error;
        }
        return {
          percentage: asBatteryPercentage(percentageResult.data),
          isCharging: asBatteryFlags(flagsResult.data).charging !== CHARGING_MODE_NONE,
        };
      },
    ),
    checkErrorCause: checkErrorCauseStateMachine,
    getBackup: fromPromise(
      async ({
        input,
      }: {
        input: {
          storage: DeviceBackupStorage;
          deviceModelId: DeviceModelId;
        };
      }): Promise<DeviceBackup | undefined> => {
        return input.storage.getBackup(input.deviceModelId);
      },
    ),
  },
  actions: {
    sendStateUpdate: enqueueActions(({ context, enqueue }, state: PreChecksState) => {
      if (context.lastSentState !== null && isSameState(context.lastSentState, state)) {
        return;
      }
      log(LOG_TYPE, `state: ${state.type}`);
      enqueue.sendTo(context.parentRef, {
        type: OsUpdatesOrchestratorStateMachineEventType.STATE_UPDATE,
        state,
      });
      enqueue.assign({ lastSentState: state });
    }),
    logState: (_, name: string) => {
      log(LOG_TYPE, `state: ${name}`);
    },
    logError: ({ context }, name: string) => {
      log(LOG_TYPE, `state: ${name}`, { error: context.error });
    },
    logData: (_, params: { message: string; data: Record<string, unknown> }) => {
      log(LOG_TYPE, params.message, params.data);
    },
    sendStop: sendTo(({ context }) => context.parentRef, {
      type: OsUpdatesOrchestratorStateMachineEventType.STOP,
    } as const),
  },
  guards: {
    isBootloaderOrOsu: ({ context }) =>
      context.osVersion !== null && (context.osVersion.isBootloader || context.osVersion.isOsu),
    hasOsUpdateToPerform: ({ context }) => context.osUpdates.length > 0,
    hasDeprecatedApps: ({ context }) => context.deprecatedApps.length > 0,
    hasBattery: ({ context }) => DEVICE_MODELS_WITH_BATTERY.has(context.connectedDevice.modelId),
  },
  delays: {
    poll: POLL_INTERVAL_MS,
  },
}).createMachine({
  id: "preChecks",
  context: ({ input, self }) => ({
    ...input,
    lastSentState: null,
    lastAction: null,
    hasUnexplainedRecovery: false,
    batteryPercentage: 0,
    osVersion: null,
    deprecatedApps: [],
    error: null,
    nextAction: null,
    send: self.send,
  }),
  initial: "GetOsVersion",
  on: {
    [DeviceSituationEventType.DEVICE_SITUATION_UPDATE]: {
      actions: {
        type: "sendStateUpdate",
        params: ({ context, event }) =>
          toPreChecksState(event, () =>
            context.send({ type: PreChecksStateMachineEventType.CANCEL }),
          ),
      },
    },
  },
  states: {
    GetOsVersion: {
      entry: assign({ lastAction: PreChecksStateMachineLastAction.GetOsVersion }),
      invoke: {
        src: "getOsVersion",
        input: ({ context }) => ({
          dmk: context.dmk,
          sessionId: context.connectedDevice.sessionId,
        }),
        onDone: {
          actions: assign({
            osVersion: ({ event }) => event.output,
          }),
          target: "CheckOsVersion",
        },
        onError: {
          actions: assign({ error: ({ event }) => event.error }),
          target: "CheckErrorCause",
        },
      },
    },
    CheckOsVersion: {
      always: [
        {
          guard: "isBootloaderOrOsu",
          actions: assign({ nextAction: PreChecksNextAction.PerformOsUpdates }),
          target: "Done",
        },
        {
          target: "WaitingForAppAndVersion",
        },
      ],
    },
    WaitingForAppAndVersion: {
      invoke: {
        src: "waitForAppAndVersion",
        input: ({ context }) => ({
          dmk: context.dmk,
          sessionId: context.connectedDevice.sessionId,
          daInput: { unlockTimeout: context.unlockTimeout },
        }),
        onSnapshot: {
          actions: {
            type: "sendStateUpdate",
            params: ({ event }) => {
              const requiredUserInteraction =
                event.snapshot.context.intermediateValue?.requiredUserInteraction;
              switch (requiredUserInteraction) {
                case UserInteractionRequired.UnlockDevice:
                  return { type: PreChecksStateType.DEVICE_LOCKED };
                case UserInteractionRequired.None:
                case undefined:
                  return { type: PreChecksStateType.LOADING };
                default: {
                  const unhandled: never = requiredUserInteraction;
                  return unhandled;
                }
              }
            },
          },
        },
        onDone: [
          {
            guard: ({ event }) => event.output.isLeft(),
            actions: assign({ error: ({ event }) => event.output.extract() }),
            target: "CheckErrorCause",
          },
          {
            guard: ({ event }) =>
              event.output.map(({ name }) => isDashboardName(name)).orDefault(false),
            // Ends the chain resumed from GetOsVersion: its success alone would not clear the flag.
            actions: assign({ hasUnexplainedRecovery: false }),
            target: "CheckOsUpdates",
          },
          {
            target: "GoToDashboard",
          },
        ],
      },
    },
    GoToDashboard: {
      invoke: {
        src: "goToDashboard",
        input: ({ context }) => ({
          dmk: context.dmk,
          sessionId: context.connectedDevice.sessionId,
          daInput: { unlockTimeout: context.unlockTimeout },
        }),
        onSnapshot: {
          actions: {
            type: "sendStateUpdate",
            params: ({ event }) => {
              const requiredUserInteraction =
                event.snapshot.context.intermediateValue?.requiredUserInteraction;
              switch (requiredUserInteraction) {
                case UserInteractionRequired.UnlockDevice:
                  return { type: PreChecksStateType.DEVICE_LOCKED };
                case UserInteractionRequired.None:
                case undefined:
                  return { type: PreChecksStateType.LOADING };
                default: {
                  const unhandled: never = requiredUserInteraction;
                  return unhandled;
                }
              }
            },
          },
        },
        onDone: [
          {
            guard: ({ event }) => event.output.isLeft(),
            actions: assign({ error: ({ event }) => event.output.extract() }),
            target: "CheckErrorCause",
          },
          {
            target: "WaitingForAppAndVersion",
          },
        ],
      },
    },
    CheckOsUpdates: {
      always: [
        {
          guard: "hasOsUpdateToPerform",
          target: "GetDeprecatedApps",
        },
        {
          target: "CheckExistingBackup",
        },
      ],
    },
    GetDeprecatedApps: {
      entry: assign({ lastAction: PreChecksStateMachineLastAction.GetDeprecatedApps }),
      invoke: {
        src: "getDeprecatedApps",
        input: ({ context }) => ({
          dmk: context.dmk,
          sessionId: context.connectedDevice.sessionId,
          daInput: {
            unlockTimeout: context.unlockTimeout ?? 0,
            targetOsVersion: context.osUpdates[context.osUpdates.length - 1].finalFirmware.name,
          },
        }),
        onSnapshot: {
          actions: {
            type: "sendStateUpdate",
            params: ({ event }) => {
              const requiredUserInteraction =
                event.snapshot.context.intermediateValue?.requiredUserInteraction;
              switch (requiredUserInteraction) {
                case UserInteractionRequired.UnlockDevice:
                  return { type: PreChecksStateType.DEVICE_LOCKED };
                case UserInteractionRequired.AllowSecureConnection:
                  return { type: PreChecksStateType.AWAITING_ALLOW_SECURE_CONNECTION };
                case UserInteractionRequired.None:
                case undefined:
                  return { type: PreChecksStateType.LOADING };
                default: {
                  const unhandled: never = requiredUserInteraction;
                  return unhandled;
                }
              }
            },
          },
        },
        onDone: [
          {
            guard: ({ event }) =>
              event.output.isLeft() && isAllowSecureConnectionRefusedError(event.output.extract()),
            actions: assign({ error: ({ event }) => event.output.extract() }),
            target: "AllowSecureConnectionRefused",
          },
          {
            guard: ({ event }) => event.output.isLeft(),
            actions: assign({ error: ({ event }) => event.output.extract() }),
            target: "CheckErrorCause",
          },
          {
            actions: assign({
              deprecatedApps: ({ event }) => event.output.toMaybe().orDefault([]),
              hasUnexplainedRecovery: false,
            }),
            target: "CheckDeprecatedApps",
          },
        ],
      },
    },
    AllowSecureConnectionRefused: {
      entry: {
        type: "sendStateUpdate",
        params: ({ context }) => ({
          type: PreChecksStateType.ALLOW_SECURE_CONNECTION_REFUSED,
          retry: () => context.send({ type: PreChecksStateMachineEventType.RETRY }),
          cancel: () => context.send({ type: PreChecksStateMachineEventType.CANCEL }),
        }),
      },
      on: {
        [PreChecksStateMachineEventType.RETRY]: "GetDeprecatedApps",
        [PreChecksStateMachineEventType.CANCEL]: "Canceled",
      },
    },
    CheckDeprecatedApps: {
      always: [
        {
          guard: "hasDeprecatedApps",
          target: "AwaitingDeprecatedAppsConfirmation",
        },
        {
          target: "CheckDeviceModel",
        },
      ],
    },
    AwaitingDeprecatedAppsConfirmation: {
      entry: {
        type: "sendStateUpdate",
        params: ({ context }) => ({
          type: PreChecksStateType.DEPRECATED_APPS_WARNING,
          appNames: context.deprecatedApps,
          continue: () => context.send({ type: PreChecksStateMachineEventType.CONTINUE }),
          cancel: () => context.send({ type: PreChecksStateMachineEventType.CANCEL }),
        }),
      },
      on: {
        [PreChecksStateMachineEventType.CONTINUE]: {
          target: "CheckDeviceModel",
          actions: { type: "sendStateUpdate", params: { type: PreChecksStateType.LOADING } },
        },
        [PreChecksStateMachineEventType.CANCEL]: "Canceled",
      },
    },
    CheckDeviceModel: {
      always: [
        {
          guard: "hasBattery",
          target: "GetBatteryStatus",
        },
        {
          actions: assign({ nextAction: PreChecksNextAction.CreateBackup }),
          target: "Done",
        },
      ],
    },
    CheckExistingBackup: {
      invoke: {
        src: "getBackup",
        input: ({ context }) => ({
          storage: context.storage,
          deviceModelId: context.connectedDevice.modelId,
        }),
        onDone: [
          {
            guard: ({ event }) => event.output !== undefined,
            actions: assign({ nextAction: PreChecksNextAction.RestoreBackup }),
            target: "Done",
          },
          {
            actions: assign({ nextAction: PreChecksNextAction.Completed }),
            target: "Done",
          },
        ],
        onError: {
          actions: assign({ error: ({ event }) => event.error }),
          target: "UnrecoverableError",
        },
      },
    },
    GetBatteryStatus: {
      entry: assign({ lastAction: PreChecksStateMachineLastAction.GetBatteryStatus }),
      invoke: {
        src: "getBatteryStatus",
        input: ({ context }) => ({
          dmk: context.dmk,
          sessionId: context.connectedDevice.sessionId,
        }),
        onDone: [
          {
            guard: ({ event }) =>
              event.output.percentage >= MIN_BATTERY_PERCENTAGE || event.output.isCharging,
            actions: assign({
              nextAction: PreChecksNextAction.CreateBackup,
              hasUnexplainedRecovery: false,
            }),
            target: "Done",
          },
          {
            actions: assign({
              batteryPercentage: ({ event }) => event.output.percentage,
              hasUnexplainedRecovery: false,
            }),
            target: "AwaitingChargingMode",
          },
        ],
        onError: {
          actions: assign({ error: ({ event }) => event.error }),
          target: "CheckErrorCause",
        },
      },
    },
    AwaitingChargingMode: {
      entry: {
        type: "sendStateUpdate",
        params: ({ context }) => ({
          type: PreChecksStateType.BATTERY_TOO_LOW,
          currentPercentage: context.batteryPercentage,
          cancel: () => context.send({ type: PreChecksStateMachineEventType.CANCEL }),
        }),
      },
      after: {
        poll: "GetBatteryStatus",
      },
      on: {
        [PreChecksStateMachineEventType.CANCEL]: "Canceled",
      },
    },
    CheckErrorCause: {
      entry: { type: "logError", params: "CheckErrorCause" },
      on: {
        [PreChecksStateMachineEventType.CANCEL]: "Canceled",
      },
      invoke: {
        src: "checkErrorCause",
        input: ({ context, self }) => ({
          dmk: context.dmk,
          connectedDevice: context.connectedDevice,
          error: context.error,
          hostRef: self,
        }),
        onDone: [
          {
            guard: ({ context, event }) =>
              isRepeatedUnexplainedRecovery(context.hasUnexplainedRecovery, event.output),
            target: "UnrecoverableError",
          },
          {
            guard: ({ event }) => isRecovered(event.output),
            actions: assign({
              connectedDevice: ({ context, event }) =>
                isRecovered(event.output) ? event.output.connectedDevice : context.connectedDevice,
              hasUnexplainedRecovery: ({ context, event }) =>
                hasUnexplainedRecoveryAfter(context.hasUnexplainedRecovery, event.output),
            }),
            target: "ResumeLastAction",
          },
          {
            target: "UnrecoverableError",
          },
        ],
        onError: {
          target: "UnrecoverableError",
        },
      },
    },
    ResumeLastAction: {
      entry: [
        {
          type: "logData",
          params: ({ context }) => ({
            message: "state: ResumeLastAction",
            data: { lastAction: context.lastAction },
          }),
        },
        { type: "sendStateUpdate", params: { type: PreChecksStateType.LOADING } },
      ],
      always: Object.entries(resumeTarget).map(([lastAction, target]) => ({
        guard: ({ context }: { context: PreChecksStateMachineContext }) =>
          context.lastAction === lastAction,
        target,
      })),
    },
    UnrecoverableError: {
      entry: [
        { type: "logError", params: "UnrecoverableError" },
        {
          type: "sendStateUpdate",
          params: ({ context }) => ({
            type: PreChecksStateType.UNEXPECTED_ERROR,
            error: context.error,
            cancel: () => context.send({ type: PreChecksStateMachineEventType.CANCEL }),
          }),
        },
      ],
      on: {
        [PreChecksStateMachineEventType.CANCEL]: "Canceled",
      },
    },
    Canceled: {
      entry: [{ type: "logState", params: "Canceled" }, "sendStop"],
    },
    Done: {
      type: "final",
      entry: {
        type: "logData",
        params: ({ context }) => ({
          message: "state: Done",
          data: { nextAction: context.nextAction },
        }),
      },
    },
  },
  output: ({ context }) => ({
    nextAction: context.nextAction!,
    deprecatedApps: context.deprecatedApps,
  }),
});
