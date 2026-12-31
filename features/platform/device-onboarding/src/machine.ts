import { and, sendTo, setup } from "xstate";
import { firmwareCheck } from "./actors/firmwareCheck";
import { genuineCheck } from "./actors/genuineCheck";
import { readDeviceState } from "./actors/readDeviceState";
import { seedPolling } from "./actors/seedPolling";
import { sendEarlyCheckExit, toggleEarlyCheck } from "./actors/toggleEarlyCheck";
import { unlockPolling } from "./actors/unlockPolling";
import {
  contextActions,
  currentVerdict,
  exitContract,
  initialContext,
  type ExitOutput,
} from "./internals/contextActions";
import { isDeviceBusy, isDeviceDisconnected } from "./device/errors";
import { EarlyCheckToggle } from "./device/toggleEarlyCheckCommand";
import { isTouchscreen } from "./internals/deviceModel";
import { firmwareSettled } from "./internals/firmwareCheckState";
import { requiresLegacyFlow, updateWaitsForSeed } from "./firmwareRules";
import { reportsSetupDone } from "./deviceReady";
import { finishesSetupOnQuit } from "./postSetupFirmware";
import { isOnRecoveryKeyScreen, isWelcomeStep } from "./types.internals";
import {
  isRecoveryKeyBackupInProgress,
  OnboardingStep,
  type DeviceOnboardingContext,
  type DeviceOnboardingInput,
  type DeviceOnboardingOutput,
  type OnboardingEvent,
} from "./types";

function stepIs(...steps: OnboardingStep[]) {
  const matching = new Set(steps);

  return ({ event }: { event: OnboardingEvent }) =>
    event.type === "STEP_CHANGED" && matching.has(event.state.currentOnboardingStep);
}

const stopsHere = {};
const busyPollIntervalMs = 1000;

const readReplacementSession = {
  guard: "isReplacementSession",
  target: "readingState",
  reenter: true,
  actions: "startNewSession",
} as const;

const waitForBusyDisconnect = {
  guard: "deviceReadIsDisconnect",
  target: "deviceBusyFailurePending",
} as const;

function readState({ pollBusy = false } = {}) {
  return {
    invoke: {
      src: "readDeviceState",
      input: ({ context }: { context: DeviceOnboardingContext }) => ({
        dmk: context.dmk,
        sessionId: context.sessionId,
        initialRead: context.onboardedOnEntry === null,
        delayMs: pollBusy ? busyPollIntervalMs : 0,
      }),
    },
    on: {
      SESSION_CHANGED: readReplacementSession,
      DEVICE_STATE_READ: { target: "routing", actions: "rememberDeviceState" },
      DEVICE_STATE_UNREADABLE: { target: "routing", actions: "rememberUnreadableDeviceState" },
      DEVICE_STATE_FAILED: [
        { guard: "deviceReadIsBusy", target: "deviceBusy", reenter: true },
        ...(pollBusy ? [waitForBusyDisconnect] : []),
        { target: "legacyFallback" },
      ],
      DEVICE_IN_BOOTLOADER: "bootloaderRecovery",
      DEVICE_IN_OSU: "bootloaderRecovery",
    },
  } as const;
}

const firmwareUpdateDelegated = {
  on: {
    LOCKED: stopsHere,
    TRANSPORT_LOST: stopsHere,
    QUIT: stopsHere,
    SESSION_CHANGED: stopsHere,
    FIRMWARE_UPDATE_RECONNECT_REQUIRED: {
      target: "#deviceOnboarding.awaitingSessionAfterFirmwareUpdate",
      actions: [
        "forgetFirmwareCheck",
        "clearGenuineVerdict",
        "rememberUpdateReconnect",
        "startReturningFromFirmwareUpdate",
      ],
    },
    FIRMWARE_UPDATE_FLOW_CLOSED: [
      { guard: "dismissedUnlockOnSameSession", target: "firmwareUpdateOffered" },
      {
        target: "#deviceOnboarding.readingState",
        actions: [
          "forgetFirmwareCheck",
          "forgetAttestationAfterUpdate",
          "rememberUpdateFlowClosed",
          "startReturningFromFirmwareUpdate",
        ],
      },
    ],
  },
} as const;

/**
 * Once the device is seeded and attested on this session, leaving skips only the held-back update,
 * and the success screen shows.
 */
const quitEndsSetup = {
  guard: "finishesSetupOnQuit",
  target: "#deviceOnboarding.setupExit",
  actions: "rememberFirmwareSkipped",
} as const;

/** A final state. The host's `leaveOnboarding` runs once, when the machine enters it. */
function exitWith(reason: ExitOutput["reason"]) {
  return {
    type: "final",
    entry: { type: "leaveOnboarding", params: { reason } },
    output: { reason } satisfies ExitOutput,
  } as const;
}

// Must outlast the BLE reconnection window (15s Android, 10s iOS), after which the session reports NOT_CONNECTED.
const SESSION_SETTLE_TIMEOUT_MS = 20_000;

export const deviceOnboardingMachine = setup({
  types: {
    context: {} as DeviceOnboardingContext,
    events: {} as OnboardingEvent,
    input: {} as DeviceOnboardingInput,
    output: {} as DeviceOnboardingOutput,
  },
  actors: {
    readDeviceState,
    genuineCheck,
    firmwareCheck,
    toggleEarlyCheck,
    seedPolling,
    unlockPolling,
  },
  delays: {
    sessionSettle: SESSION_SETTLE_TIMEOUT_MS,
  },
  actions: {
    ...contextActions,
    // Not awaited: the device can hold its answer until the user acts on it.
    sendEarlyCheckExit: ({ context }) => sendEarlyCheckExit(context.dmk, context.sessionId),
    // The host provides it: the lib does not know the app's store or navigation.
    leaveOnboarding: (_args, _params: ExitOutput) => undefined,
  },
  guards: {
    requiresLegacyFlow: ({ context }) =>
      context.firmwareVersion === null ||
      requiresLegacyFlow({
        currentVersion: context.firmwareVersion,
        deviceModelId: context.deviceModelId,
        isOnboarded: context.isOnboarded,
      }),
    unseededNotConnected: ({ context }) => !context.isOnboarded && !context.connectUnseededDevice,
    // On entry only: a device seeded during this flow must not fall back in the middle of it.
    seededNotConnected: ({ context }) =>
      context.onboardedOnEntry === true && !context.connectSeededDevice,
    deviceNotGenuine: ({ context }) => currentVerdict(context)?.isGenuine === false,
    awaitsStart: ({ context }) => !context.hasStarted,
    canShowEarlyCheck: ({ context }) =>
      !context.checksPaused &&
      isTouchscreen(context.deviceModelId) &&
      !context.isOnboarded &&
      currentVerdict(context) === null,
    shouldRunGenuineCheck: ({ context }) =>
      !context.checksPaused && currentVerdict(context) === null,
    shouldRunFirmwareCheck: ({ context }) =>
      !context.checksPaused &&
      currentVerdict(context)?.isGenuine === true &&
      !firmwareSettled(context.firmware),
    updateWaitsForSeed: ({ context }) =>
      !context.checksPaused &&
      currentVerdict(context)?.isGenuine === true &&
      context.firmware === null &&
      context.firmwareVersion !== null &&
      updateWaitsForSeed({
        currentVersion: context.firmwareVersion,
        deviceModelId: context.deviceModelId,
        isOnboarded: context.isOnboarded,
      }),
    sessionAttested: ({ context }) => currentVerdict(context)?.isGenuine === true,
    // A firmware check already run on the seeded device, after a reconnection, answered it.
    finishesSetupOnQuit: ({ context }) => finishesSetupOnQuit(context),
    updateDeferred: ({ context }) =>
      context.updateAfterSetup &&
      (context.firmware === null || context.firmware.kind === "deferred"),
    updateAwaitingAnswer: ({ context }) =>
      !context.checksPaused && context.firmware?.kind === "offered",
    checksAlreadyPassed: ({ context }) =>
      currentVerdict(context)?.isGenuine === true && firmwareSettled(context.firmware),
    successAlreadyAcknowledged: ({ context }) =>
      context.successAcknowledgedOnSession === context.sessionId,
    acknowledgedSeededDevice: ({ context }) =>
      context.successAcknowledgedOnSession === context.sessionId &&
      context.onboardedOnEntry === true,
    onEarlyCheckScreen: ({ context }) => context.onEarlyCheckScreen,
    isOnboarded: ({ context }) => context.isOnboarded,
    onboardedOnEntry: ({ context }) => context.onboardedOnEntry === true,
    offerSync: ({ context }) => context.offerSync,
    isReplacementSession: ({ context, event }) =>
      event.type === "SESSION_CHANGED" && event.sessionId !== context.sessionId,
    dismissedUnlockOnSameSession: ({ context, event }) =>
      event.type === "FIRMWARE_UPDATE_FLOW_CLOSED" &&
      event.reason === "unlockDismissed" &&
      event.sessionId === context.sessionId,
    deviceReadIsBusy: ({ context, event }) =>
      context.onboardedOnEntry === null &&
      event.type === "DEVICE_STATE_FAILED" &&
      isDeviceBusy(event.output),
    deviceReadIsDisconnect: ({ event }) =>
      event.type === "DEVICE_STATE_FAILED" && isDeviceDisconnected(event.output),
    genuineFailureIsDisconnect: ({ event }) =>
      (event.type === "GENUINE_CHECK_FAILED" || event.type === "SECURE_CHANNEL_LOST") &&
      isDeviceDisconnected(event.failure),
    firmwareFailureIsDisconnect: ({ event }) =>
      event.type === "FIRMWARE_CHECK_FAILED" && isDeviceDisconnected(event.output),
    deviceRestarted: ({ context, event }) =>
      event.type === "STEP_CHANGED" &&
      isWelcomeStep(event.state.currentOnboardingStep) &&
      !isOnRecoveryKeyScreen(event.state) &&
      context.currentSetupStep !== null,
    stepBackupRecoveryKey: ({ event }) =>
      event.type === "STEP_CHANGED" &&
      isOnRecoveryKeyScreen(event.state) &&
      isRecoveryKeyBackupInProgress(event.state.recoveryKeyStatus),
    deviceIsReady: ({ context, event }) =>
      event.type === "STEP_CHANGED" && reportsSetupDone(event.state, context.recoveryKeyBackupOpen),
    stepNaming: stepIs(OnboardingStep.ChooseName),
    stepPin: stepIs(OnboardingStep.Pin),
    stepSetupChoice: stepIs(OnboardingStep.SetupChoice),
    stepNewSeed: stepIs(OnboardingStep.NewDevice, OnboardingStep.NewDeviceConfirming),
    stepRestoreChoice: stepIs(OnboardingStep.SetupChoiceRestore),
    stepRestoreWords: stepIs(OnboardingStep.RestoreSeed),
    stepRestoreRecover: stepIs(OnboardingStep.RecoverRestore),
    stepRestoreRecoveryKey: stepIs(OnboardingStep.RestoreCharon),
  },
}).createMachine({
  id: "deviceOnboarding",
  context: ({ input }) => initialContext(input),
  initial: "readingState",
  on: {
    LOCKED: ".deviceLocked",
    TRANSPORT_LOST: ".awaitingSession",
    QUIT: [quitEndsSetup, { target: ".quitting" }],
    // Also here, not only in awaitingSession: the device can lock before SESSION_READY.
    SESSION_CHANGED: { actions: "startNewSession" },
    // Outside deviceSetup there is no seed polling to resume, but the pause must still clear.
    RESUME_POLLING: { actions: "resumePolling" },
  },
  output: ({ context, event }) => exitContract(context, event.output),
  states: {
    readingState: readState(),
    deviceBusy: readState({ pollBusy: true }),
    deviceBusyFailurePending: {
      after: { sessionSettle: "legacyFallback" },
      on: { SESSION_CHANGED: readReplacementSession },
    },

    routing: {
      always: [
        { guard: "deviceNotGenuine", target: "checks.notGenuineSupport" },
        { guard: "requiresLegacyFlow", target: "legacyFallback" },
        { guard: "unseededNotConnected", target: "legacyFallback" },
        { guard: "seededNotConnected", target: "legacyFallback" },
        { guard: "awaitsStart", target: "awaitingStart" },
        { guard: "canShowEarlyCheck", target: "checks.enteringEarlyCheckScreen" },
        { target: "checks.checksIdle" },
      ],
    },

    awaitingStart: {
      entry: "finishReturningFromFirmwareUpdate",
      on: { CONTINUE: { target: "routing", actions: "rememberStart" } },
    },

    checks: {
      entry: "finishReturningFromFirmwareUpdate",
      on: {
        SESSION_CHANGED: [
          {
            guard: "isReplacementSession",
            target: "#deviceOnboarding.readingState",
            actions: "startNewSession",
          },
          stopsHere,
        ],
      },
      initial: "checksIdle",
      states: {
        enteringEarlyCheckScreen: {
          // On as soon as Enter is sent: a quit before the device answers must still leave it.
          entry: "enterEarlyCheckScreen",
          invoke: {
            src: "toggleEarlyCheck",
            input: ({ context }) => ({
              dmk: context.dmk,
              sessionId: context.sessionId,
              toggle: EarlyCheckToggle.Enter,
            }),
          },
          on: {
            EARLY_CHECK_TOGGLED: "checksIdle",
            EARLY_CHECK_UNAVAILABLE: "checksIdle",
          },
        },

        checksIdle: {
          always: [
            { guard: "shouldRunGenuineCheck", target: "genuineCheck" },
            { guard: "updateAwaitingAnswer", target: "firmwareUpdateOffered" },
            { guard: "updateWaitsForSeed", target: "checksDone", actions: "deferUpdate" },
            { guard: "shouldRunFirmwareCheck", target: "firmwareCheck" },
            { guard: "checksAlreadyPassed", target: "checksDone" },
          ],
          on: { RETRY: { actions: "resumeChecks" } },
        },

        genuineCheck: {
          invoke: {
            src: "genuineCheck",
            input: ({ context }) => ({
              dmk: context.dmk,
              sessionId: context.sessionId,
            }),
          },
          // The check keeps running while the device asks to allow the secure connection.
          initial: "running",
          states: {
            running: { on: { ALLOW_SECURE_CONNECTION_REQUESTED: "awaitingApproval" } },
            awaitingApproval: { on: { SECURE_CONNECTION_ALLOWED: "running" } },
          },
          on: {
            GENUINE_CHECK_PASSED: { target: "checksIdle", actions: "rememberGenuineChecked" },
            GENUINE_CHECK_REFUSED: { target: "genuineFailed", actions: "rememberGenuineFailure" },
            GENUINE_CHECK_FAILED: [
              {
                guard: "genuineFailureIsDisconnect",
                target: "genuineFailurePending",
                actions: "rememberGenuineFailure",
              },
              { target: "genuineFailed", actions: "rememberGenuineFailure" },
            ],
            SECURE_CHANNEL_LOST: [
              {
                guard: "genuineFailureIsDisconnect",
                target: "genuineFailurePending",
                actions: "rememberGenuineFailure",
              },
              { target: "genuineFailed", actions: "rememberGenuineFailure" },
            ],
            DEVICE_NOT_GENUINE: { target: "notGenuineSupport", actions: "rememberGenuineFailure" },
          },
        },

        genuineFailurePending: {
          after: { sessionSettle: "genuineFailed" },
        },

        genuineFailed: {
          on: {
            RETRY: { target: "genuineCheck", actions: ["forgetGenuineFailure", "resumeChecks"] },
            CLOSE: { target: "checksIdle", actions: "pauseChecks" },
          },
        },

        notGenuineSupport: {
          on: {
            CLOSE: { target: "checksIdle", actions: "pauseChecks" },
          },
        },

        firmwareCheck: {
          invoke: {
            src: "firmwareCheck",
            input: ({ context }) => ({
              dmk: context.dmk,
              sessionId: context.sessionId,
            }),
          },
          on: {
            FIRMWARE_UP_TO_DATE: { target: "checksDone", actions: "rememberFirmwareUpToDate" },
            FIRMWARE_UPDATE_AVAILABLE: {
              target: "firmwareUpdateOffered",
              actions: "rememberAvailableUpdate",
            },
            FIRMWARE_CHECK_FAILED: [
              { guard: "firmwareFailureIsDisconnect", target: "firmwareFailurePending" },
              { target: "firmwareCheckFailed" },
            ],
          },
        },

        firmwareFailurePending: {
          after: { sessionSettle: "firmwareCheckFailed" },
        },

        firmwareCheckFailed: {
          on: {
            RETRY: "firmwareCheck",
            SKIP: { target: "checksDone", actions: "rememberFirmwareSkipped" },
            CLOSE: { target: "checksIdle", actions: "pauseChecks" },
          },
        },

        firmwareUpdateOffered: {
          on: {
            USER_ACCEPT: {
              target: "firmwareUpdateDelegated",
              actions: "clearSkipNeedsConfirmation",
            },
            USER_DECLINE: { target: "checksDone", actions: "rememberFirmwareDeclined" },
          },
        },

        firmwareUpdateDelegated,

        checksDone: {
          always: [
            { guard: "onEarlyCheckScreen", target: "leavingEarlyCheckScreen" },
            { target: "checksSucceeded" },
          ],
        },

        leavingEarlyCheckScreen: {
          invoke: {
            src: "toggleEarlyCheck",
            input: ({ context }) => ({
              dmk: context.dmk,
              sessionId: context.sessionId,
              toggle: EarlyCheckToggle.Exit,
            }),
          },
          on: {
            EARLY_CHECK_TOGGLED: { target: "checksSucceeded", actions: "leaveEarlyCheckScreen" },
            EARLY_CHECK_UNAVAILABLE: {
              target: "checksSucceeded",
              actions: "leaveEarlyCheckScreen",
            },
          },
        },

        checksSucceeded: {
          always: [
            { guard: "acknowledgedSeededDevice", target: "#deviceOnboarding.onboardedExit" },
            { guard: "successAlreadyAcknowledged", target: "#deviceOnboarding.deviceSetup" },
          ],
          on: {
            CONTINUE: [
              {
                guard: "onboardedOnEntry",
                target: "#deviceOnboarding.onboardedExit",
                actions: "acknowledgeSuccess",
              },
              { target: "#deviceOnboarding.deviceSetup", actions: "acknowledgeSuccess" },
            ],
          },
        },
      },
    },

    onboardedExit: {
      always: [{ guard: "offerSync", target: "syncOffer" }, { target: "done" }],
    },

    setupExit: {
      always: { target: "done" },
    },

    deviceSetup: {
      initial: "waiting",
      invoke: {
        id: "seedPolling",
        src: "seedPolling",
        input: ({ context }) => ({
          dmk: context.dmk,
          sessionId: context.sessionId,
          paused: context.pollingPaused,
        }),
      },
      on: {
        PAUSE_POLLING: { actions: sendTo("seedPolling", { type: "PAUSE" }) },
        RESUME_POLLING: {
          actions: [sendTo("seedPolling", { type: "RESUME" }), "resumePolling"],
        },
        POLLING_PAUSED: { actions: "pausePolling" },
        STEP_CHANGED: [
          {
            guard: "stepBackupRecoveryKey",
            target: ".backupRecoveryKey",
            actions: "rememberSetupStep",
          },
          {
            guard: "deviceRestarted",
            target: "#deviceOnboarding.routing",
            actions: ["rememberSetupStep", "forgetSetupProgress"],
          },
          {
            guard: and(["deviceIsReady", "updateDeferred", "sessionAttested"]),
            target: "#deviceOnboarding.postSetupFirmware",
            actions: ["rememberSetupStep", "rememberOnboarded"],
          },
          // The session changed during setup: its genuine check runs first, then the seeded checks
          // offer the update.
          {
            guard: and(["deviceIsReady", "updateDeferred"]),
            target: "#deviceOnboarding.readingState",
            actions: ["rememberSetupStep", "rememberOnboarded"],
          },
          {
            guard: "deviceIsReady",
            target: "#deviceOnboarding.setupExit",
            actions: "rememberSetupStep",
          },
          { guard: "stepNaming", target: ".naming", actions: "rememberSetupStep" },
          { guard: "stepPin", target: ".pin", actions: "rememberSetupStep" },
          { guard: "stepSetupChoice", target: ".setupChoice", actions: "rememberSetupStep" },
          { guard: "stepNewSeed", target: ".newSeed", actions: "rememberSetupStep" },
          { guard: "stepRestoreChoice", target: ".restoreChoice", actions: "rememberSetupStep" },
          { guard: "stepRestoreWords", target: ".restoreWords", actions: "rememberSetupStep" },
          { guard: "stepRestoreRecover", target: ".restoreRecover", actions: "rememberSetupStep" },
          {
            guard: "stepRestoreRecoveryKey",
            target: ".restoreRecoveryKey",
            actions: "rememberSetupStep",
          },
          { actions: "rememberSetupStep" },
        ],
      },
      states: {
        waiting: {},
        naming: {},
        pin: {},
        setupChoice: {},
        newSeed: {},
        backupRecoveryKey: {},
        restoreChoice: {},
        restoreWords: {},
        restoreRecover: {},
        restoreRecoveryKey: {},
      },
    },

    // The update an unseeded Nano held back until it was seeded.
    postSetupFirmware: {
      initial: "firmwareCheck",
      // A check on the old session would answer for the new one: attest the new one first.
      on: {
        SESSION_CHANGED: { target: "#deviceOnboarding.readingState", actions: "startNewSession" },
      },
      states: {
        firmwareCheck: {
          invoke: {
            src: "firmwareCheck",
            input: ({ context }) => ({
              dmk: context.dmk,
              sessionId: context.sessionId,
            }),
          },
          on: {
            FIRMWARE_UP_TO_DATE: {
              target: "#deviceOnboarding.setupExit",
              actions: "rememberFirmwareUpToDate",
            },
            FIRMWARE_UPDATE_AVAILABLE: {
              target: "firmwareUpdateOffered",
              actions: "rememberAvailableUpdate",
            },
            FIRMWARE_CHECK_FAILED: "firmwareCheckFailed",
          },
        },

        firmwareCheckFailed: {
          on: {
            RETRY: "firmwareCheck",
            SKIP: {
              target: "#deviceOnboarding.setupExit",
              actions: "rememberFirmwareSkipped",
            },
            CLOSE: {
              target: "#deviceOnboarding.setupExit",
              actions: "rememberFirmwareSkipped",
            },
          },
        },

        firmwareUpdateOffered: {
          on: {
            // The flag stays until the update is answered: the user may come back without updating.
            USER_ACCEPT: {
              target: "firmwareUpdateDelegated",
              actions: "clearSkipNeedsConfirmation",
            },
            USER_DECLINE: {
              target: "#deviceOnboarding.setupExit",
              actions: "rememberFirmwareDeclined",
            },
          },
        },

        firmwareUpdateDelegated,
      },
    },

    syncOffer: exitWith("offerLedgerSync"),
    done: exitWith("completed"),

    deviceLocked: {
      invoke: {
        src: "unlockPolling",
        input: ({ context }) => ({ dmk: context.dmk, sessionId: context.sessionId }),
      },
      on: { UNLOCKED: "readingState" },
    },
    awaitingSession: {
      on: {
        SESSION_READY: { target: "readingState", actions: "startNewSession" },
        QUIT: [quitEndsSetup, { target: "#deviceOnboarding.exitOnboarding" }],
      },
    },
    awaitingSessionAfterFirmwareUpdate: {
      on: {
        SESSION_READY: { target: "readingState", actions: "startNewSession" },
        QUIT: "#deviceOnboarding.exitOnboarding",
        LOCKED: stopsHere,
        TRANSPORT_LOST: stopsHere,
        SESSION_CHANGED: stopsHere,
      },
    },

    quitting: {
      always: [
        {
          guard: "onEarlyCheckScreen",
          target: "exitOnboarding",
          actions: ["sendEarlyCheckExit", "leaveEarlyCheckScreen"],
        },
        { target: "exitOnboarding" },
      ],
    },

    legacyFallback: exitWith("legacyFallback"),
    bootloaderRecovery: exitWith("resumeFirmwareUpdate"),
    exitOnboarding: exitWith("userQuit"),
  },
});
