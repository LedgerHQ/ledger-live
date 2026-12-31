import { UserInteractionRequired, type DeviceModelId } from "@ledgerhq/device-management-kit";
import {
  CreateBackupDeviceAction,
  type Backup,
  type CreateBackupDAInput,
} from "@ledgerhq/dmk-ledger-wallet";
import { log } from "@ledgerhq/logs";
import { assign, enqueueActions, fromPromise, sendTo, setup } from "xstate";
import { createDeviceActionStateMachine } from "@features/platform-device-kit";
import type { DeviceBackup } from "@domain/entity-device-os-update";
import { CreateBackupStateType, type CreateBackupState } from "../../types/CreateBackupState";
import type { DeviceBackupStorage } from "../../types/DeviceBackupStorage";
import { toDomainDeviceBackup } from "../../utils/dmk/toDomainDeviceBackup";
import { OsUpdatesOrchestratorStateMachineEventType } from "../orchestrator/types";
import { checkErrorCauseStateMachine } from "../shared/checkErrorCauseStateMachine";
import { DeviceSituationEventType, isRecovered } from "../shared/types";
import {
  hasUnexplainedRecoveryAfter,
  isRepeatedUnexplainedRecovery,
} from "../shared/utils/unexplainedRecovery";
import { isAllowSecureConnectionRefusedError } from "../shared/utils/isPromptRefusedError";
import { BACKUP_MAX_AGE_MS } from "./constants";
import {
  CreateBackupStateMachineEventType,
  CreateBackupStateMachineLastAction,
  type CreateBackupStateMachineContext,
  type CreateBackupStateMachineEvent,
  type CreateBackupStateMachineInput,
} from "./types";
import { isSameState } from "./utils/isSameState";
import { resumeTarget } from "./utils/resumeTarget";
import { toCreateBackupState } from "./utils/toCreateBackupState";

const LOG_TYPE = "OsUpdatesCreateBackup";

export const createBackupStateMachine = setup({
  types: {
    input: {} as CreateBackupStateMachineInput,
    context: {} as CreateBackupStateMachineContext,
    events: {} as CreateBackupStateMachineEvent,
  },
  actors: {
    getBackup: fromPromise(
      async ({
        input,
      }: {
        input: { storage: DeviceBackupStorage; deviceModelId: DeviceModelId };
      }): Promise<DeviceBackup | undefined> => {
        return input.storage.getBackup(input.deviceModelId);
      },
    ),
    createBackup: createDeviceActionStateMachine({
      createDeviceAction: (input: CreateBackupDAInput) => new CreateBackupDeviceAction({ input }),
    }),
    saveBackup: fromPromise(
      async ({
        input,
      }: {
        input: { storage: DeviceBackupStorage; deviceModelId: DeviceModelId; backup: Backup };
      }): Promise<void> => {
        return input.storage.saveBackup(input.deviceModelId, toDomainDeviceBackup(input.backup));
      },
    ),
    checkErrorCause: checkErrorCauseStateMachine,
  },
  actions: {
    sendStateUpdate: enqueueActions(({ context, enqueue }, state: CreateBackupState) => {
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
    logEvent: (_, name: string) => {
      log(LOG_TYPE, `event: ${name}`);
    },
    sendStop: sendTo(({ context }) => context.parentRef, {
      type: OsUpdatesOrchestratorStateMachineEventType.STOP,
    } as const),
  },
  guards: {
    hasExistingBackup: ({ context }) => context.existingBackup !== undefined,
    hasFreshBackup: ({ context }) =>
      context.existingBackup !== undefined &&
      Date.now() - context.existingBackup.createdAt.getTime() < BACKUP_MAX_AGE_MS,
  },
}).createMachine({
  id: "createBackup",
  context: ({ input, self }) => ({
    ...input,
    lastSentState: null,
    lastAction: null,
    hasUnexplainedRecovery: false,
    existingBackup: undefined,
    backup: null,
    error: null,
    send: self.send,
  }),
  initial: "GetExistingBackup",
  on: {
    [DeviceSituationEventType.DEVICE_SITUATION_UPDATE]: {
      actions: {
        type: "sendStateUpdate",
        params: ({ context, event }) =>
          toCreateBackupState(event, () =>
            context.send({ type: CreateBackupStateMachineEventType.CANCEL }),
          ),
      },
    },
  },
  states: {
    GetExistingBackup: {
      invoke: {
        src: "getBackup",
        input: ({ context }) => ({
          storage: context.storage,
          deviceModelId: context.connectedDevice.modelId,
        }),
        onDone: {
          actions: assign({ existingBackup: ({ event }) => event.output }),
          target: "CheckExistingBackup",
        },
        onError: {
          actions: assign({ error: ({ event }) => event.error }),
          target: "UnrecoverableError",
        },
      },
    },
    CheckExistingBackup: {
      always: [
        // A backup taken moments ago still reflects the device, so reuse it without asking.
        {
          guard: "hasFreshBackup",
          target: "Done",
        },
        {
          guard: "hasExistingBackup",
          target: "AwaitingBackupSelection",
        },
        {
          target: "CreateBackup",
        },
      ],
    },
    AwaitingBackupSelection: {
      entry: {
        type: "sendStateUpdate",
        params: ({ context }) => ({
          type: CreateBackupStateType.AWAITING_BACKUP_SELECTION,
          backupCreatedAt: context.existingBackup!.createdAt,
          useExistingBackup: () =>
            context.send({ type: CreateBackupStateMachineEventType.USE_EXISTING_BACKUP }),
          createNewBackup: () =>
            context.send({ type: CreateBackupStateMachineEventType.CREATE_NEW_BACKUP }),
        }),
      },
      on: {
        [CreateBackupStateMachineEventType.USE_EXISTING_BACKUP]: {
          target: "Done",
          actions: { type: "logEvent", params: "useExistingBackup" },
        },
        [CreateBackupStateMachineEventType.CREATE_NEW_BACKUP]: {
          target: "CreateBackup",
          actions: { type: "logEvent", params: "createNewBackup" },
        },
      },
    },
    CreateBackup: {
      entry: [
        { type: "logState", params: "CreateBackup" },
        assign({ lastAction: CreateBackupStateMachineLastAction.CreateBackup }),
      ],
      invoke: {
        src: "createBackup",
        input: ({ context }) => ({
          dmk: context.dmk,
          sessionId: context.connectedDevice.sessionId,
          daInput: {
            unlockTimeout: context.unlockTimeout ?? 0,
            skipDeprecatedApps: context.deprecatedApps,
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
                  return { type: CreateBackupStateType.DEVICE_LOCKED };
                case UserInteractionRequired.AllowSecureConnection:
                  return { type: CreateBackupStateType.AWAITING_ALLOW_SECURE_CONNECTION };
                case UserInteractionRequired.None:
                case undefined:
                  return { type: CreateBackupStateType.LOADING };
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
              backup: ({ event }) => event.output.toMaybe().extractNullable(),
              hasUnexplainedRecovery: false,
            }),
            target: "SaveBackup",
          },
        ],
      },
    },
    SaveBackup: {
      entry: [
        { type: "logState", params: "SaveBackup" },
        { type: "sendStateUpdate", params: { type: CreateBackupStateType.LOADING } },
      ],
      invoke: {
        src: "saveBackup",
        input: ({ context }) => ({
          storage: context.storage,
          deviceModelId: context.connectedDevice.modelId,
          backup: context.backup!,
        }),
        onDone: {
          target: "Done",
        },
        onError: {
          actions: assign({ error: ({ event }) => event.error }),
          target: "UnrecoverableError",
        },
      },
    },
    AllowSecureConnectionRefused: {
      entry: {
        type: "sendStateUpdate",
        params: ({ context }) => ({
          type: CreateBackupStateType.ALLOW_SECURE_CONNECTION_REFUSED,
          retry: () => context.send({ type: CreateBackupStateMachineEventType.RETRY }),
          cancel: () => context.send({ type: CreateBackupStateMachineEventType.CANCEL }),
        }),
      },
      on: {
        [CreateBackupStateMachineEventType.RETRY]: {
          target: "CreateBackup",
          actions: { type: "logEvent", params: "retry" },
        },
        [CreateBackupStateMachineEventType.CANCEL]: "Canceled",
      },
    },
    CheckErrorCause: {
      entry: { type: "logError", params: "CheckErrorCause" },
      on: {
        [CreateBackupStateMachineEventType.CANCEL]: "Canceled",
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
        { type: "logState", params: "ResumeLastAction" },
        { type: "sendStateUpdate", params: { type: CreateBackupStateType.LOADING } },
      ],
      always: Object.entries(resumeTarget).map(([lastAction, target]) => ({
        guard: ({ context }: { context: CreateBackupStateMachineContext }) =>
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
            type: CreateBackupStateType.UNEXPECTED_ERROR,
            error: context.error,
            cancel: () => context.send({ type: CreateBackupStateMachineEventType.CANCEL }),
          }),
        },
      ],
      on: {
        [CreateBackupStateMachineEventType.CANCEL]: "Canceled",
      },
    },
    Canceled: {
      entry: [{ type: "logState", params: "Canceled" }, "sendStop"],
    },
    Done: {
      type: "final",
      entry: { type: "logState", params: "Done" },
    },
  },
});
