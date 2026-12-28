import {
  DeviceActionStatus,
  DeviceModelId as DmkDeviceModelId,
  DeviceStatus,
  GenuineCheckDeviceAction,
} from "@ledgerhq/device-management-kit";
import { OnboardingStep, type DeviceOnboardingState } from "@features/platform-device-onboarding";
import { activeDeviceSessionSubject } from "@ledgerhq/live-dmk-shared";
import type { DeviceInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";
import { act, renderHook, waitFor, withFlagOverrides } from "tests/testSetup";
import { BehaviorSubject, Observable, of } from "rxjs";
import { useDeviceOnboardingToolSession } from "LLD/features/DevTools/DeviceOnboarding/useDeviceOnboardingTool";

type SessionState = { deviceStatus: DeviceStatus };

let mockSessionState = new BehaviorSubject<SessionState>({ deviceStatus: DeviceStatus.CONNECTED });
const mockOpenSession = jest.fn();
const mockGetConnectedDevice = jest.fn((_input: { sessionId: string }) => ({}) as unknown);
const mockDisconnect = jest.fn(async (_input: { sessionId: string }) => undefined);
const mockConnectedDevices = new Map<string, { id: string; name: string; modelId: string }>();

const mockDmk = {
  getConnectedDevice: (input: { sessionId: string }) => mockGetConnectedDevice(input),
  listConnectedDevices: () => [] as Array<{ sessionId: string }>,
  getDeviceSessionState: () => mockSessionState.asObservable(),
  sendCommand: () => new Promise(() => undefined),
  disconnect: (input: { sessionId: string }) => mockDisconnect(input),
  executeDeviceAction: ({ deviceAction }: { deviceAction: object }) => ({
    observable: of({
      status: DeviceActionStatus.Completed,
      output:
        deviceAction instanceof GenuineCheckDeviceAction
          ? { isGenuine: true }
          : [{ finalFirmware: { version: "1.5.0" } }],
    }),
    cancel: () => undefined,
  }),
};

jest.mock("@ledgerhq/live-dmk-desktop", () => {
  class MockTransport {
    static open() {
      return mockOpenSession();
    }
    constructor(
      public dmk: unknown,
      public sessionId: string,
    ) {}
    close() {}
  }
  return {
    DeviceManagementKitTransport: MockTransport,
    getDeviceManagementKit: () => mockDmk,
    connectDevice: (options: {
      onConnected: (result: { dmk: unknown; sessionId: string; connectedDevice: unknown }) => void;
    }) =>
      new Observable(() => {
        queueMicrotask(() =>
          options.onConnected({
            dmk: mockDmk,
            sessionId: "session-2",
            connectedDevice: { id: "device-id", name: "Nano X", modelId: "nanoX" },
          }),
        );
      }),
    ConnectDeviceUIStateTypes: {},
    mockserverIdentifier: "mockserver",
    webHidTransportIdentifier: "web-hid",
  };
});

const firmwareLookup: {
  status: string;
  deviceInfo: DeviceInfo | null;
  firmwareUpdateContext: FirmwareUpdateContext | null;
} = { status: "idle", deviceInfo: null, firmwareUpdateContext: null };

jest.mock("@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware", () => ({
  useGetLatestAvailableFirmware: () => ({ state: firmwareLookup }),
}));

const setDrawer = jest.fn();
jest.mock("~/renderer/drawers/Provider", () => ({
  setDrawer: (...args: unknown[]) => setDrawer(...args),
}));

jest.mock("~/renderer/hooks/useKeepScreenAwake", () => ({ useKeepScreenAwake: () => undefined }));

jest.mock("~/renderer/modals/UpdateFirmwareModal", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("~/renderer/screens/manager/FirmwareUpdate", () => ({ initialStepId: () => "idCheck" }));

const nanoX = { id: "device-id", name: "Nano X", modelId: DmkDeviceModelId.NANO_X };
const stax = { id: "other-device", name: "Stax", modelId: DmkDeviceModelId.STAX };

const seededDevice: DeviceOnboardingState = {
  isOnboarded: true,
  isInRecoveryMode: false,
  managerAllowed: true,
  currentOnboardingStep: OnboardingStep.Ready,
  seedWordIndex: 0,
  seedPhraseWordCount: 24,
  recoveryKeyStatus: null,
};

function useSession() {
  const { session, toolState } = useDeviceOnboardingToolSession();
  return { ...session, ...toolState };
}

function openTransportTo(sessionId: string) {
  mockOpenSession.mockImplementation(async () => {
    const transport = new (jest.requireMock(
      "@ledgerhq/live-dmk-desktop",
    ).DeviceManagementKitTransport)(mockDmk, sessionId);
    return transport;
  });
}

async function reachFirmwareHandover(result: { current: ReturnType<typeof useSession> }) {
  act(() => result.current.connect());
  await waitFor(() => expect(result.current.state).toBe("readingState"));
  act(() => {
    result.current.send({
      type: "DEVICE_STATE_READ",
      state: seededDevice,
      firmwareVersion: "2.4.0",
    });
  });
  await waitFor(() => expect(result.current.state).toBe("awaitingStart"));
  act(() => {
    result.current.send({ type: "CONTINUE" });
  });
  await waitFor(() => expect(result.current.state).toBe("checks.firmwareUpdateOffered"));
  act(() => {
    result.current.send({ type: "USER_ACCEPT" });
  });
  await waitFor(() => expect(result.current.state).toBe("checks.firmwareUpdateDelegated"));
}

const SEEDED_DEVICE_FLOW = withFlagOverrides({
  deviceOnboarding: { enabled: true, params: { connectSeededDevice: true } },
});

describe("the desktop onboarding session", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSessionState = new BehaviorSubject<SessionState>({ deviceStatus: DeviceStatus.CONNECTED });
    mockConnectedDevices.clear();
    activeDeviceSessionSubject.next(null);
    firmwareLookup.status = "idle";
    firmwareLookup.deviceInfo = null;
    firmwareLookup.firmwareUpdateContext = null;
    mockGetConnectedDevice.mockReturnValue(nanoX);
    openTransportTo("session-1");
  });

  it("opens the update drawer, then resumes the machine on the new session after the update and the reboot", async () => {
    const { result, rerender } = renderHook(() => useSession(), {
      initialState: SEEDED_DEVICE_FLOW,
    });
    await reachFirmwareHandover(result);

    firmwareLookup.status = "ongoing";
    rerender(undefined);

    firmwareLookup.status = "available-firmware";
    firmwareLookup.deviceInfo = { version: "2.4.0", isOSU: false, mcuVersion: "1.0" } as DeviceInfo;
    firmwareLookup.firmwareUpdateContext = {
      osu: {},
      final: { name: "2.5.0" },
      shouldFlashMCU: false,
    } as FirmwareUpdateContext;
    rerender(undefined);
    await waitFor(() => expect(setDrawer).toHaveBeenCalled());
    const drawerProps = setDrawer.mock.calls[0][1] as {
      onDrawerClose: () => void;
      setFirmwareUpdateCompleted: (completed: boolean) => void;
    };

    act(() => drawerProps.setFirmwareUpdateCompleted(true));
    act(() => {
      mockSessionState.next({ deviceStatus: DeviceStatus.NOT_CONNECTED });
    });
    await waitFor(() => expect(result.current.device).toBeNull());
    mockSessionState = new BehaviorSubject<SessionState>({ deviceStatus: DeviceStatus.CONNECTED });
    act(() => drawerProps.onDrawerClose());

    await waitFor(() => expect(result.current.device?.sessionId).toBe("session-2"));
    expect(result.current.state).not.toBe("awaitingSessionAfterFirmwareUpdate");
    expect(result.current.state).not.toBe("checks.firmwareUpdateDelegated");
    expect(result.current.error).toBeNull();
  });

  it("resumes the machine when the same Ledger is plugged back in after a disconnect", async () => {
    const { result } = renderHook(() => useSession(), { initialState: SEEDED_DEVICE_FLOW });
    act(() => result.current.connect());
    await waitFor(() => expect(result.current.state).toBe("readingState"));
    const actor = result.current.actorRef.current;

    act(() => {
      mockSessionState.next({ deviceStatus: DeviceStatus.NOT_CONNECTED });
    });
    await waitFor(() => expect(result.current.state).toBe("awaitingSession"));

    mockSessionState = new BehaviorSubject<SessionState>({ deviceStatus: DeviceStatus.CONNECTED });
    openTransportTo("session-2");
    act(() => result.current.connect());

    await waitFor(() => expect(result.current.device?.sessionId).toBe("session-2"));
    await waitFor(() => expect(result.current.state).toBe("readingState"));
    expect(result.current.actorRef.current).toBe(actor);
  });

  it("restarts the machine on the new identity when another Ledger replaces the lost one", async () => {
    const { result } = renderHook(() => useSession(), { initialState: SEEDED_DEVICE_FLOW });
    act(() => result.current.connect());
    await waitFor(() => expect(result.current.state).toBe("readingState"));
    expect(result.current.context?.deviceModelId).toBe(DmkDeviceModelId.NANO_X);

    act(() => {
      mockSessionState.next({ deviceStatus: DeviceStatus.NOT_CONNECTED });
    });
    await waitFor(() => expect(result.current.device).toBeNull());

    mockSessionState = new BehaviorSubject<SessionState>({ deviceStatus: DeviceStatus.CONNECTED });
    mockGetConnectedDevice.mockReturnValue(stax);
    openTransportTo("session-2");
    act(() => result.current.connect());

    await waitFor(() => expect(result.current.context?.deviceModelId).toBe(DmkDeviceModelId.STAX));
    expect(result.current.device?.sessionId).toBe("session-2");
    expect(result.current.snapshot?.context.deviceId).toBe("other-device");
  });
});
