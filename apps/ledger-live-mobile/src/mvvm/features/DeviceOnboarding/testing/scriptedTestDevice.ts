import {
  CommandResultFactory,
  DeviceActionStatus,
  DeviceModelId,
  DeviceStatus,
  GenuineCheckDeviceAction,
  isSuccessCommandResult,
  UnknownDAError,
  UserInteractionRequired,
  type CommandResult,
  type DeviceActionState,
  type DeviceManagementKit,
  type DiscoveredDevice,
  type GenuineCheckDAError,
  type GenuineCheckDAIntermediateValue,
  type GenuineCheckDAOutput,
  type DeviceActionIntermediateValue,
  type GetOsVersionResponse,
} from "@ledgerhq/device-management-kit";
import {
  createDeviceManagementKit,
  createSessionStream,
  createTestStream,
  type SessionStream,
  type TestStream,
} from "@features/platform-device-onboarding/testing";
import {
  EarlyCheckToggle,
  ToggleEarlyCheckCommand,
  type AvailableFirmwareUpdate,
} from "@features/platform-device-onboarding";
import { rnBleTransportIdentifier } from "@ledgerhq/live-dmk-mobile";
import { DeviceModelId as LedgerDeviceModelId } from "@ledgerhq/types-devices";
import { mockOsUpdate } from "@domain/entity-device-os-update/schema.mock";

const staxName = "Ledger Stax";

type OsVersionAnswer = {
  seVersion?: string;
  onboardingState?: string;
  numberOfWords?: number;
  currentWordIndex?: number;
  isOnboarded?: boolean;
};

function osVersionResponse({
  seVersion = "1.4.0",
  onboardingState,
  numberOfWords,
  currentWordIndex,
  isOnboarded = false,
}: OsVersionAnswer): GetOsVersionResponse {
  return {
    isBootloader: false,
    isOsu: false,
    seVersion,
    recoveryKeyStatus: null,
    secureElementFlags: {
      isOnboarded,
      isInRecoveryMode: false,
      isSecureConnectionAllowed: false,
      onboardingState,
      numberOfWords,
      currentWordIndex,
    },
  } as unknown as GetOsVersionResponse;
}

type GenuineCheckState = DeviceActionState<
  GenuineCheckDAOutput,
  GenuineCheckDAError,
  GenuineCheckDAIntermediateValue
>;
type FirmwareCheckState = DeviceActionState<
  AvailableFirmwareUpdate[],
  unknown,
  DeviceActionIntermediateValue
>;

export type ScriptedTestDevice = {
  dmk: DeviceManagementKit;
  readonly disconnect: jest.Mock;
  readonly sessionId: string;
  setSession(sessionId: string): void;
  show(): void;
  hide(): void;
  unplug(): void;
  answerState(options: OsVersionAnswer): void;
  acceptToggle(): void;
  requestSecureConnection(): void;
  allowSecureConnection(): void;
  passGenuineCheck(): void;
  failGenuineCheck(): void;
  requestFirmwareUnlock(): void;
  reportFirmwareUpToDate(): void;
  reportAvailableFirmware(updates?: AvailableFirmwareUpdate[]): void;
  failFirmwareCheck(): void;
  isWatching(sessionId: string): boolean;
  /** What the device screen shows: the early-check (genuine check) screen once Enter is accepted. */
  showsEarlyCheckScreen(): boolean;
};

export type ScriptedTestDeviceOptions = {
  modelId?: DeviceModelId;
  ledgerModelId?: LedgerDeviceModelId;
  name?: string;
};

/** A Bluetooth device whose commands and checks answer only what the test queues. */
export function createScriptedTestDevice({
  modelId = DeviceModelId.STAX,
  ledgerModelId = LedgerDeviceModelId.stax,
  name = staxName,
}: ScriptedTestDeviceOptions = {}): ScriptedTestDevice {
  const foundDevices = createTestStream<DiscoveredDevice[]>({ current: [] });
  const sessions = new Map<string, SessionStream>();
  const commandReplies = createReplyQueue<unknown>();
  const genuineChecks: TestStream<GenuineCheckState>[] = [];
  const firmwareChecks: TestStream<FirmwareCheckState>[] = [];
  let sessionId = "session-1";
  const deviceId = "device-id";
  let onEarlyCheckScreen = false;

  const sendCommand = jest.fn(async ({ command }: { command: object }) => {
    // The machine checks the open app before each read. The device is on the dashboard: it
    // answers at once and takes no reply the test queued.
    if ("name" in command && command.name === "getAppAndVersion") {
      return CommandResultFactory({ data: { name: "BOLOS", version: "1.0.0" } });
    }
    const reply = await commandReplies.next();
    if (
      command instanceof ToggleEarlyCheckCommand &&
      isSuccessCommandResult(reply as CommandResult<unknown>)
    ) {
      onEarlyCheckScreen = command.getApdu().p2 === EarlyCheckToggle.Enter;
    }
    return reply;
  });
  const executeDeviceAction = jest.fn(({ deviceAction }: { deviceAction: object }) => {
    if (isAction(deviceAction, GenuineCheckDeviceAction)) return startDeviceAction(genuineChecks);
    return startDeviceAction(firmwareChecks);
  });

  const disconnect = jest.fn(() => Promise.resolve());
  const dmk = createDeviceManagementKit({
    listConnectedDevices: () => [],
    listenToAvailableDevices: () => foundDevices.events,
    connect: () => Promise.resolve(sessionId),
    disconnect,
    getConnectedDevice: ({ sessionId: id }) => ({
      id: deviceId,
      name,
      type: "BLE",
      sessionId: id,
      modelId,
      transport: rnBleTransportIdentifier,
    }),
    getDeviceSessionState: ({ sessionId: id }) => getSession(id).events,
    sendCommand,
    executeDeviceAction,
  });

  return {
    dmk,
    disconnect,
    get sessionId() {
      return sessionId;
    },
    setSession(nextId: string) {
      sessionId = nextId;
    },
    show() {
      foundDevices.push([
        {
          id: deviceId,
          name,
          transport: rnBleTransportIdentifier,
          deviceModel: { id: ledgerModelId, model: modelId, name },
        } as DiscoveredDevice,
      ]);
    },
    hide() {
      foundDevices.push([]);
    },
    unplug() {
      getSession(sessionId).set(DeviceStatus.NOT_CONNECTED);
    },
    answerState(options) {
      commandReplies.push(CommandResultFactory({ data: osVersionResponse(options) }));
    },
    acceptToggle() {
      commandReplies.push(CommandResultFactory({ data: undefined }));
    },
    requestSecureConnection() {
      last(genuineChecks).push({
        status: DeviceActionStatus.Pending,
        intermediateValue: {
          requiredUserInteraction: UserInteractionRequired.AllowSecureConnection,
        } as GenuineCheckDAIntermediateValue,
      });
    },
    allowSecureConnection() {
      last(genuineChecks).push({
        status: DeviceActionStatus.Pending,
        intermediateValue: {
          requiredUserInteraction: UserInteractionRequired.None,
        } as GenuineCheckDAIntermediateValue,
      });
    },
    passGenuineCheck() {
      last(genuineChecks).push({
        status: DeviceActionStatus.Completed,
        output: { isGenuine: true } as GenuineCheckDAOutput,
      });
    },
    failGenuineCheck() {
      last(genuineChecks).push({
        status: DeviceActionStatus.Error,
        error: new UnknownDAError(),
      });
    },
    requestFirmwareUnlock() {
      last(firmwareChecks).push({
        status: DeviceActionStatus.Pending,
        intermediateValue: { requiredUserInteraction: UserInteractionRequired.UnlockDevice },
      });
    },
    reportFirmwareUpToDate() {
      last(firmwareChecks).push({
        status: DeviceActionStatus.Completed,
        output: [],
      });
    },
    reportAvailableFirmware(updates = [mockOsUpdate()]) {
      last(firmwareChecks).push({
        status: DeviceActionStatus.Completed,
        output: updates,
      });
    },
    failFirmwareCheck() {
      last(firmwareChecks).push({
        status: DeviceActionStatus.Error,
        error: new UnknownDAError(),
      });
    },
    isWatching(id: string) {
      return sessions.get(id)?.watched === true;
    },
    showsEarlyCheckScreen() {
      return onEarlyCheckScreen;
    },
  };

  function getSession(id: string): SessionStream {
    const states = sessions.get(id) ?? createSessionStream();
    sessions.set(id, states);
    return states;
  }
}

function createReplyQueue<T>() {
  const replies: T[] = [];
  const waiting: Array<(reply: T) => void> = [];

  return {
    next: () =>
      replies.length > 0
        ? Promise.resolve(replies.shift() as T)
        : new Promise<T>(resolve => waiting.push(resolve)),
    push(reply: T) {
      const resolve = waiting.shift();
      if (resolve) resolve(reply);
      else replies.push(reply);
    },
  };
}

function startDeviceAction<State>(actions: TestStream<State>[]) {
  const action = createTestStream<State>();
  actions.push(action);
  return { observable: action.events, cancel: jest.fn() };
}

function last<State>(actions: TestStream<State>[]): TestStream<State> {
  const action = actions.at(-1);
  if (!action) throw new Error("The device action has not started");
  return action;
}

function isAction(action: object, expected: typeof GenuineCheckDeviceAction): boolean {
  return action instanceof expected || action.constructor.name === expected.name;
}
