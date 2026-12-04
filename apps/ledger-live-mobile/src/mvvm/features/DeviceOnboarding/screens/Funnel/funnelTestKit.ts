import { track, trackPage } from "@shared/analytics";
import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useIsFocused } from "@react-navigation/native";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import {
  deviceOnboardingMachine,
  SeedPath,
  type AvailableFirmwareUpdate,
  type DeviceOnboardingContext,
  type FirmwareCheck,
} from "@features/platform-device-onboarding";
import type { KnownDevice } from "@ledgerhq/live-dmk-shared";
import type { State } from "~/reducers/types";
import { NavigatorName, ScreenName } from "~/const";
import type { DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import type { ChecksScreenProps } from "LLM/features/DeviceOnboarding/screens/Checks";
import type { UpdateStep } from "@features/flow-device-onboarding";
import {
  type DeviceOnboardingHost,
  useDeviceOnboardingSession,
} from "LLM/features/DeviceOnboarding/hooks/DeviceOnboardingProvider";
import {
  giveUpAfterPowerOnMs,
  powerOnAfterUpdateDelayMs,
} from "LLM/features/DeviceOnboarding/utils/deviceOff";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
  getPreviousTrackingPage: jest.fn(() => "Page Pairing"),
}));

export const events = () => jest.mocked(track).mock.calls.map(([event]) => event);
export const pages = () => jest.mocked(trackPage).mock.calls.map(([page]) => page.category);
export const clicks = () =>
  jest
    .mocked(track)
    .mock.calls.filter(([event]) => event === "button_clicked")
    .map(([, props]) => (props && "button" in props ? props.button : undefined));

export const screensOf = (
  checks: Pick<ChecksScreenProps, "screensFor">,
  step: UpdateStep | null = null,
) => checks.screensFor?.(step).map(({ tracking }) => tracking.category) ?? [];

export const unseededExit = { onboardedOnEntry: false } as DeviceOnboardingContext;

export const goBack = jest.fn();
export const resetNavigation = jest.fn();
export const navigate = jest.fn();
export type RemovalEvent = {
  preventDefault: () => void;
  data: { action: { type: string } };
};
export const listeners = new Map<string, (event: RemovalEvent) => void>();
let mockRouteParams: { pairedDeviceId?: string; wasReadOnlyAtEntry: boolean } = {
  wasReadOnlyAtEntry: true,
};

export function setRouteParams(next: typeof mockRouteParams) {
  mockRouteParams = next;
}

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual<typeof import("@react-navigation/native")>("@react-navigation/native"),
  useNavigation: () => ({
    goBack,
    navigate,
    reset: resetNavigation,
    getParent: () => undefined,
    addListener: (event: string, handler: (event: RemovalEvent) => void) => {
      listeners.set(event, handler);
      return jest.fn();
    },
  }),
  useRoute: () => ({ params: mockRouteParams }),
  useIsFocused: jest.fn(() => true),
}));

jest.mock("LLM/features/DeviceOnboarding/hooks/DeviceOnboardingProvider", () => {
  const recorded = {
    host: null as DeviceOnboardingHost | null,
  };
  return {
    recorded,
    useDeviceOnboardingSession: jest.fn(),
    useDeviceOnboardingHost: (host: DeviceOnboardingHost) => {
      recorded.host = host;
    },
  };
});

export const { recorded } = jest.requireMock(
  "LLM/features/DeviceOnboarding/hooks/DeviceOnboardingProvider",
) as {
  recorded: { host: DeviceOnboardingHost | null };
};
jest.mock("LLM/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter", () => {
  const actual = jest.requireActual(
    "LLM/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter",
  );
  return {
    ...actual,
    useFirmwareUpdateHandoverAdapter: (input: unknown) => {
      firmwareUpdateHandover(input);
      return { close: closeFirmwareHandover };
    },
  };
});

export const closeFirmwareHandover = jest.fn();
export const firmwareUpdateHandover = jest.fn();
export const useSession = jest.mocked(useDeviceOnboardingSession);
export const send = jest.fn();

export const device = {
  deviceId: "device-id",
  deviceName: "Ledger Stax",
  modelId: DeviceModelId.stax,
  wired: false,
};

export function doneWithSeed(seedPath: string): DeviceOnboardingSession {
  return session({
    state: "done",
    context: {
      onboardedOnEntry: false,
      checksPaused: false,
    } as DeviceOnboardingSession["context"],
    snapshot: { context: { seedPath } } as DeviceOnboardingSession["snapshot"],
  });
}

export function session(overrides: Partial<DeviceOnboardingSession> = {}): DeviceOnboardingSession {
  return {
    status: "running",
    device: null,
    liveDevice: device,
    state: "checks.firmwareCheck",
    context: null,
    snapshot: null,
    exit: null,
    sendableEvents: [],
    error: null,
    connect: jest.fn(),
    adopt: jest.fn(),
    discard: jest.fn(),
    send,
    reset: jest.fn(),
    reconnectAfterUpdate: jest.fn(),
    abortFirmwareReconnect: jest.fn(),
    actorRef: { current: null },
    portsRef: { current: null },
    ...overrides,
  };
}

export function checksModel(model: ReturnType<typeof useDeviceOnboardingFunnelViewModel>) {
  if (model.status !== "checks") throw new Error(model.status);
  return model;
}

export function checksOf(model: ReturnType<typeof useDeviceOnboardingFunnelViewModel>) {
  return checksModel(model).checks;
}

export function setupOf(model: ReturnType<typeof useDeviceOnboardingFunnelViewModel>) {
  if (model.status !== "setup") throw new Error(model.status);
  return model.setup;
}

export const nanoX = { ...device, deviceName: "Ledger Nano X", modelId: DeviceModelId.nanoX };

/** The OS check after setup shows on the setup screen; any other check on the checks screen. */
export function skipFirmwareCheckOf(model: ReturnType<typeof useDeviceOnboardingFunnelViewModel>) {
  if (model.status === "setup") return model.setup.checks?.onSkipFirmwareCheck;
  return checksOf(model).onSkipFirmwareCheck;
}

export function quitOf(model: ReturnType<typeof useDeviceOnboardingFunnelViewModel>) {
  if (model.status === "setup") return model.setup.onQuit;
  return checksOf(model).onQuit;
}

export function recoverOf(model: ReturnType<typeof useDeviceOnboardingFunnelViewModel>) {
  if (model.status !== "recoverNewSeed") throw new Error(model.status);
  return model.recoverNewSeed;
}

export function restoreOf(model: ReturnType<typeof useDeviceOnboardingFunnelViewModel>) {
  if (model.status !== "recoverRestore") throw new Error(model.status);
  return model.recoverRestore;
}

export function successOf(model: ReturnType<typeof useDeviceOnboardingFunnelViewModel>) {
  if (model.status !== "success") throw new Error(model.status);
  return model.success;
}

export const recoverEnabled = { protectServicesMobile: { enabled: true } };

export function renderRecoverFunnel() {
  return renderHook(() => useDeviceOnboardingFunnelViewModel(), {
    overrideInitialState: withFlagOverrides(recoverEnabled),
  });
}

export function renderFunnelWithSyncOffer(flags: Parameters<typeof withFlagOverrides>[0] = {}) {
  return renderHook(() => useDeviceOnboardingFunnelViewModel(), {
    overrideInitialState: withFlagOverrides({
      deviceOnboarding: { enabled: true, params: { offerLedgerSync: true } },
      ...flags,
    }),
  });
}

export const syncOfferParams = {
  device,
  wasReadOnlyAtEntry: true,
  unseeded: true,
  seededResult: null,
};

export function useFunnelViewModel(props: void) {
  void props;
  return useDeviceOnboardingFunnelViewModel();
}

export function renderFunnel() {
  return renderHook(useFunnelViewModel);
}

export function unseededContext(
  overrides: Partial<NonNullable<DeviceOnboardingSession["context"]>> = {},
): DeviceOnboardingSession["context"] {
  return {
    onboardedOnEntry: false,
    checksPaused: false,
    ...overrides,
  } as DeviceOnboardingSession["context"];
}

export function seededContext(
  overrides: Partial<NonNullable<DeviceOnboardingSession["context"]>> = {},
): DeviceOnboardingSession["context"] {
  return {
    onboardedOnEntry: true,
    deviceModelId: "stax",
    checksPaused: false,
    ...overrides,
  } as DeviceOnboardingSession["context"];
}

export function seededMachineContext(
  overrides: Partial<DeviceOnboardingContext> = {},
): DeviceOnboardingContext {
  return {
    sessionId: "s1",
    onboardedOnEntry: true,
    connectSeededDevice: true,
    isOnboarded: true,
    deviceModelId: "stax",
    firmwareVersion: "2.4.0",
    offerSync: false,
    checksPaused: false,
    firmware: null,
    genuineVerdict: null,
    lastGenuineFailure: null,
    ...overrides,
  } as DeviceOnboardingContext;
}

/** A snapshot the machine can really publish: an active actor holding this context. */
export function activeSnapshot(
  context: DeviceOnboardingContext,
): DeviceOnboardingSession["snapshot"] {
  return deviceOnboardingMachine.resolveState({ value: "readingState", context });
}

/** A seeded session: the flat context drives the screens, the machine context the tracking. */
export function seededSession(
  state: string,
  machine: Partial<DeviceOnboardingContext> = {},
  flat: Partial<NonNullable<DeviceOnboardingSession["context"]>> = {},
): DeviceOnboardingSession {
  return session({
    state,
    context: seededContext(flat),
    snapshot: activeSnapshot(seededMachineContext(machine)),
  });
}

export const upToDate: FirmwareCheck = { kind: "upToDate" };
export const declined: FirmwareCheck = { kind: "declined" };
export const skipped: FirmwareCheck = { kind: "skipped" };
export const availableUpdate = { finalFirmware: { version: "1.1.0" } } as AvailableFirmwareUpdate;

export function offered(update: AvailableFirmwareUpdate): FirmwareCheck {
  return { kind: "offered", update };
}

export function renderUpdateOffer() {
  useSession.mockReturnValue(
    seededSession(
      "checks.firmwareUpdateOffered",
      { firmware: offered(availableUpdate) },
      {
        firmwareVersion: "1.0.0",
        availableFirmwareVersion: "1.1.0",
      },
    ),
  );
  return checksOf(renderFunnel().result.current);
}

export function dropDuringPin(afterDrop: Partial<DeviceOnboardingSession> = {}) {
  const connect = jest.fn();
  const unseeded = unseededContext({ currentOnboardingStep: "pin" });
  useSession.mockReturnValue(session({ state: "deviceSetup.pin", context: unseeded, connect }));
  const hook = renderFunnel();
  const update = (overrides: Partial<DeviceOnboardingSession>) => {
    useSession.mockReturnValue(session({ context: unseeded, connect, ...overrides }));
    hook.rerender(undefined);
  };
  update({ state: "awaitingSession", ...afterDrop });

  return { ...hook, connect, update };
}

export const returningContext = {
  onboardedOnEntry: true,
  checksPaused: false,
  returningFromFirmwareUpdate: true,
} as DeviceOnboardingSession["context"];

export function waitingSession(extra: Partial<DeviceOnboardingSession> = {}) {
  return session({
    state: "awaitingSessionAfterFirmwareUpdate",
    context: returningContext,
    ...extra,
  });
}

export function resetFunnelMocks() {
  jest.clearAllMocks();
  listeners.clear();
  setRouteParams({ wasReadOnlyAtEntry: true });
  recorded.host = null;
}
