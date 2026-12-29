import type { HostOnboardingEvent } from "@features/platform-device-onboarding";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { createElement, useLayoutEffect } from "react";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-mobile";
import { mockOsUpdate } from "@domain/entity-device-os-update/schema.mock";
import { selectOsUpdates, setOsUpdates } from "@domain/entity-device-os-update";
import { setOverride } from "@shared/feature-flags";
import { act, renderHook, waitFor, withFlagOverrides } from "@tests/test-renderer";
import { ScreenName, BASE_NAVIGATOR_ID } from "~/const";
import { createScriptedTestDevice } from "../testing/scriptedTestDevice";
import type { DeviceOnboardingNavigatorParamList } from "../navigation/types";
import { DeviceOnboardingProvider, useOnboardingOsUpdateEnabled } from "./DeviceOnboardingProvider";
import { useFirmwareUpdateHandoverAdapter } from "./useFirmwareUpdateHandoverAdapter";
import { useGetLatestAvailableFirmware } from "@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware";

const mockPush = jest.fn();
const mockGoBack = jest.fn();
const mockCurrentPush = jest.fn();
const mockCurrentGoBack = jest.fn();
let mockFocusCallback: (() => void) | null = null;

type ParentNavigation = {
  push: typeof mockPush;
  goBack: typeof mockGoBack;
};

const mockGetParent = jest.fn((_id?: string): ParentNavigation | undefined => ({
  push: mockPush,
  goBack: mockGoBack,
}));

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({
    push: mockCurrentPush,
    goBack: mockCurrentGoBack,
    getParent: (id?: string) => mockGetParent(id),
  }),
  useFocusEffect: (callback: () => void) => {
    mockFocusCallback = callback;
  },
}));

jest.mock("@ledgerhq/live-dmk-mobile", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-mobile"),
  useDeviceManagementKit: jest.fn(),
}));

jest.mock("./useLeaveOnboarding", () => ({
  useLeaveOnboarding: () => jest.fn(),
}));

jest.mock("@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware", () => ({
  useGetLatestAvailableFirmware: jest.fn(),
}));

const mockedUseGetLatestAvailableFirmware = jest.mocked(useGetLatestAvailableFirmware);

const device: Device = {
  deviceId: "device-id",
  deviceName: "Ledger Stax",
  modelId: DeviceModelId.stax,
  wired: false,
};

const deviceInfo = { version: "1.0.0" };
const firmwareUpdateContext = { final: { name: "2.0.0" } };

describe("useFirmwareUpdateHandoverAdapter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFocusCallback = null;
    mockFirmwareState("idle");
  });

  it("opens the mobile firmware update when the machine delegates it", async () => {
    const send = jest.fn();
    const { rerender } = renderDelegated(send);

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith(
        ScreenName.FirmwareUpdate,
        expect.objectContaining({
          device,
          deviceInfo,
          firmwareUpdateContext,
          isBeforeOnboarding: true,
        }),
      ),
    );
    expect(mockGetParent).toHaveBeenCalledWith(BASE_NAVIGATOR_ID);
    expect(send).not.toHaveBeenCalled();
    expect(mockCurrentPush).not.toHaveBeenCalled();
  });

  it("should guard the exit and keep the apps backup when the delegated device is already seeded", async () => {
    const { rerender } = renderDelegated(jest.fn(), { isDeviceOnboarded: true });

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith(
        ScreenName.FirmwareUpdate,
        expect.objectContaining({
          device,
          isBeforeOnboarding: true,
          isDeviceOnboarded: true,
        }),
      ),
    );
  });

  it("should open the update a seeded nano held back until setup", async () => {
    const { rerender } = renderDelegated(jest.fn(), { isDeviceOnboarded: true });

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: "postSetupFirmware.firmwareUpdateDelegated" });

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith(
        ScreenName.FirmwareUpdate,
        expect.objectContaining({ device, isDeviceOnboarded: true }),
      ),
    );
  });

  it("opens the update on the current navigator when Base is not mounted", async () => {
    mockGetParent.mockImplementation(() => undefined);
    const send = jest.fn();
    const { rerender } = renderDelegated(send);

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });

    await waitFor(() =>
      expect(mockCurrentPush).toHaveBeenCalledWith(
        ScreenName.FirmwareUpdate,
        expect.objectContaining({ device, isBeforeOnboarding: true }),
      ),
    );
    expect(mockPush).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
    mockGetParent.mockImplementation(() => ({
      push: mockPush,
      goBack: mockGoBack,
    }));
  });

  it("closes the handover exactly once when callback and focus both report the return", async () => {
    const send = jest.fn();
    const { rerender } = renderDelegated(send);

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });

    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    const params = mockPush.mock.calls[0][1] as {
      onBackFromUpdate: () => void;
    };

    act(() => {
      params.onBackFromUpdate();
      mockFocusCallback?.();
      params.onBackFromUpdate();
    });

    expect(mockFocusCallback).not.toBeNull();
    expect(mockGoBack).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
  });

  it("should ask for a new session once when the update completed", async () => {
    const send = jest.fn();
    const onReconnectRequired = jest.fn();
    const { rerender } = renderDelegated(send, { onReconnectRequired });

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });
    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    const params = mockPush.mock.calls[0][1] as {
      onBackFromUpdate: (updateStep: string) => void;
    };

    act(() => {
      params.onBackFromUpdate("completed");
      mockFocusCallback?.();
    });

    expect(mockGoBack).toHaveBeenCalledTimes(1);
    expect(onReconnectRequired).toHaveBeenCalledTimes(1);
    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: true });
    expect(send).not.toHaveBeenCalled();
  });

  it("should ask for a new session when the user leaves a rebooted update before it completes", async () => {
    const send = jest.fn();
    const onReconnectRequired = jest.fn();
    const { rerender } = renderDelegated(send, { onReconnectRequired });

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });
    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    const params = mockPush.mock.calls[0][1] as {
      onBackFromUpdate: (updateStep: string) => void;
    };

    rerender({ currentSessionId: null });
    act(() => params.onBackFromUpdate("appsRestore"));

    expect(onReconnectRequired).toHaveBeenCalledTimes(1);
    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: false });
    expect(send).not.toHaveBeenCalled();
  });

  it("should ask for a new session when the update screen is popped after the device rebooted", async () => {
    const send = jest.fn();
    const onReconnectRequired = jest.fn();
    const { rerender } = renderDelegated(send, { onReconnectRequired });

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });
    await waitFor(() => expect(mockPush).toHaveBeenCalled());

    rerender({ currentSessionId: null });
    act(() => {
      mockFocusCallback?.();
      mockFocusCallback?.();
    });

    expect(mockGoBack).not.toHaveBeenCalled();
    expect(onReconnectRequired).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
  });

  it("closes from focus alone when the screen was popped without the back callback", async () => {
    const send = jest.fn();
    const { rerender } = renderDelegated(send);

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });
    await waitFor(() => expect(mockPush).toHaveBeenCalled());

    act(() => {
      mockFocusCallback?.();
    });

    expect(mockGoBack).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
  });

  it.each(["error", "no-available-firmware"] as const)(
    "returns control without opening the updater when metadata ends with %s",
    async status => {
      const send = jest.fn();
      const { rerender } = renderDelegated(send);

      reportFirmware(status);
      rerender({ machineState: delegated });

      await waitFor(() =>
        expect(send).toHaveBeenCalledWith({
          type: "FIRMWARE_UPDATE_FLOW_CLOSED",
          reason: "neverOpened",
        }),
      );
      expect(send).toHaveBeenCalledTimes(1);
      expect(mockPush).not.toHaveBeenCalled();
    },
  );

  it("ignores the previous metadata result when the machine delegates the update again", async () => {
    const send = jest.fn();
    const { rerender } = renderDelegated(send);

    reportFirmware("error");
    rerender({ machineState: delegated });
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));

    rerender({ machineState: "readingState" });
    reportFirmware("error");
    rerender({ machineState: delegated });

    expect(send).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();

    reportFirmware("ongoing");
    rerender({ machineState: delegated });
    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });

    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1));
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("should report that the user closed the update screen without updating", async () => {
    const send = jest.fn();
    const { rerender } = renderDelegated(send);

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });
    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1));

    const params = mockPush.mock.calls[0][1] as { onBackFromUpdate: () => void };
    act(() => params.onBackFromUpdate());

    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
  });

  it.each([
    ["the release notes are closed", "start", false],
    ["the update completed", "completed", true],
  ])("should ask for a new session after a disconnect when %s", async (_, updateStep, updated) => {
    const send = jest.fn();
    const onReconnectRequired = jest.fn();
    const { rerender } = renderDelegated(send, { onReconnectRequired });

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });
    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1));
    const params = mockPush.mock.calls[0][1] as {
      onBackFromUpdate: (updateStep: string) => void;
    };

    rerender({ currentSessionId: null });
    act(() => params.onBackFromUpdate(updateStep));

    expect(onReconnectRequired).toHaveBeenCalledTimes(1);
    expect(onReconnectRequired).toHaveBeenCalledWith({ updated });
    expect(send).not.toHaveBeenCalled();
  });

  it("should ask for a new session from focus alone after a disconnect", async () => {
    const onReconnectRequired = jest.fn();
    const { rerender } = renderDelegated(jest.fn(), { onReconnectRequired });

    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({ machineState: delegated });
    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1));

    rerender({ currentSessionId: null });
    act(() => {
      mockFocusCallback?.();
    });

    expect(onReconnectRequired).toHaveBeenCalledTimes(1);
    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: false });
  });

  it("does not open the updater when the user closes before its effect runs", () => {
    const send = jest.fn();
    const closeOnLayout = { current: false };
    reportFirmware("ongoing");

    const { rerender } = renderHook(() => {
      const handover = useFirmwareUpdateHandoverAdapter({
        device,
        isDeviceOnboarded: false,
        machineState: delegated,
        currentSessionId: "session-1",
        send,
        onReconnectRequired: jest.fn(),
      });
      useLayoutEffect(() => {
        if (closeOnLayout.current) handover.close();
      });
      return handover;
    });

    expect(mockPush).not.toHaveBeenCalled();

    closeOnLayout.current = true;
    reportFirmware("available-firmware", deviceInfo, firmwareUpdateContext);
    rerender({});

    expect(mockPush).not.toHaveBeenCalled();
    expect(mockCurrentPush).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "neverOpened",
    });
  });

  it("does not fetch firmware metadata outside the delegated state", () => {
    renderHook(() =>
      useFirmwareUpdateHandoverAdapter({
        device,
        isDeviceOnboarded: false,
        machineState: "checks.firmwareUpdateOffered",
        currentSessionId: "session-1",
        send: jest.fn(),
        onReconnectRequired: jest.fn(),
      }),
    );

    expect(mockedUseGetLatestAvailableFirmware).toHaveBeenCalledWith(
      expect.objectContaining({ isHookEnabled: false }),
    );
  });
});

const delegated = "checks.firmwareUpdateDelegated";

const innerWrapper = ({ children }: React.PropsWithChildren) =>
  createElement(DeviceOnboardingProvider, null, children);

describe("onboarding OS update session", () => {
  it.each([
    [false, false, false],
    [false, true, false],
    [true, false, false],
    [true, true, true],
    [true, undefined, false],
    [undefined, true, false],
  ])(
    "should gate Device XP for ldmkOsUpdates=%s and deviceOnboardingOsUpdate=%s",
    (ldmk, onboarding, enabled) => {
      const { result, store } = renderHook(useOnboardingOsUpdateEnabled, {
        innerWrapper,
        overrideInitialState: withFlagOverrides({
          ...(ldmk === undefined ? {} : { ldmkOsUpdates: { enabled: ldmk } }),
          ...(onboarding === undefined
            ? {}
            : { deviceOnboardingOsUpdate: { enabled: onboarding } }),
        }),
      });
      expect(result.current).toBe(enabled);
      act(() => {
        store.dispatch(setOverride({ key: "ldmkOsUpdates", value: { enabled: true } }));
        store.dispatch(
          setOverride({ key: "deviceOnboardingOsUpdate", value: { enabled: !enabled } }),
        );
      });
      expect(result.current).toBe(enabled);
    },
  );

  beforeEach(() => {
    jest.clearAllMocks();
    mockFirmwareState("idle");
  });

  it.each([false, true])(
    "should stage the ordered path before opening Device XP (onboarded=%s)",
    async onboarded => {
      const { scripted, store } = renderOsUpdate(onboarded);
      const last = mockOsUpdate();
      const first = mockOsUpdate({ finalFirmware: { ...last.finalFirmware, version: "1.5.0" } });
      const updates = [first, last];
      mockCurrentPush.mockImplementationOnce(() => {
        expect(selectOsUpdates(store.getState())).toEqual(updates);
      });
      expect(mockedUseGetLatestAvailableFirmware).toHaveBeenCalledWith(
        expect.objectContaining({ isHookEnabled: false }),
      );
      expect(scripted.dmk.executeDeviceAction).toHaveBeenCalledWith(
        expect.objectContaining({ sessionId: scripted.sessionId }),
      );
      await act(async () => scripted.reportAvailableFirmware(updates));
      expect(mockCurrentPush).toHaveBeenCalledWith(ScreenName.DeviceOnboardingOsUpdate, {
        device,
        isCurrentPath: expect.any(Function),
        onboarding: {
          sessionId: scripted.sessionId,
          phase: onboarded ? "afterSetup" : "beforeSetup",
          osVersionFrom: "1.4.0",
        },
        onBackFromUpdate: expect.any(Function),
      });
    },
  );

  it("should reconnect once when Device XP completes and the funnel regains focus", async () => {
    const { scripted, send, onReconnectRequired } = renderOsUpdate(true);
    await act(async () => scripted.reportAvailableFirmware());
    returnFromOsUpdate("completed");
    expect(mockCurrentGoBack).toHaveBeenCalledTimes(1);
    expect(onReconnectRequired).toHaveBeenCalledTimes(1);
    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: true });
    expect(send).not.toHaveBeenCalled();
  });

  it("should clear the path and report a single close without a decline", async () => {
    const { scripted, store, send, onReconnectRequired } = renderOsUpdate();
    await act(async () => scripted.reportAvailableFirmware());
    returnFromOsUpdate("start");
    expect(mockCurrentGoBack).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
    expect(selectOsUpdates(store.getState())).toEqual([]);
    expect(onReconnectRequired).not.toHaveBeenCalled();
  });

  it("should clear the staged path once when focus returns without a result", async () => {
    const { scripted, store, send, onReconnectRequired } = renderOsUpdate();
    await act(async () => scripted.reportAvailableFirmware());
    expect(selectOsUpdates(store.getState())).toHaveLength(1);

    act(() => mockFocusCallback?.());
    returnFromOsUpdate("completed");

    expect(selectOsUpdates(store.getState())).toEqual([]);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
    expect(mockCurrentGoBack).not.toHaveBeenCalled();
    expect(onReconnectRequired).not.toHaveBeenCalled();
  });

  it("should preserve another attempt's path when focus returns without a result", async () => {
    const { scripted, store } = renderOsUpdate();
    await act(async () => scripted.reportAvailableFirmware());
    const otherPath = [mockOsUpdate()];
    act(() => {
      store.dispatch(setOsUpdates(otherPath));
      mockFocusCallback?.();
    });
    expect(selectOsUpdates(store.getState())).toBe(otherPath);
  });

  it("should cancel a pending device action when the user leaves the offer", async () => {
    const { scripted, input, rerender, send } = renderOsUpdate();
    const action = jest.mocked(scripted.dmk.executeDeviceAction).mock.results[0].value;
    input.machineState = "checks.firmwareUpdateOffered";
    rerender(undefined);

    expect(action.cancel).toHaveBeenCalledTimes(1);
    await act(async () => scripted.reportAvailableFirmware());
    expect(mockCurrentPush).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("should return to onboarding when the session disappears before the action starts", async () => {
    const scripted = createScriptedTestDevice();
    jest.mocked(scripted.dmk.executeDeviceAction).mockImplementationOnce(() => {
      throw new Error("Session disconnected");
    });
    const { send } = renderOsUpdate(false, scripted);

    await waitFor(() =>
      expect(send).toHaveBeenCalledWith({
        type: "FIRMWARE_UPDATE_FLOW_CLOSED",
        reason: "neverOpened",
      }),
    );
    expect(mockCurrentPush).not.toHaveBeenCalled();
  });

  it.each(["empty", "failed", "stale"])(
    "should return without opening the updater when the path is %s",
    async outcome => {
      const { scripted, send, store, rerender, input } = renderOsUpdate();
      if (outcome === "stale") {
        input.currentSessionId = "replacement";
        rerender(undefined);
        await act(async () => scripted.reportAvailableFirmware());
      } else if (outcome === "empty") {
        await act(async () => scripted.reportFirmwareUpToDate());
      } else {
        await act(async () => scripted.failFirmwareCheck());
      }
      expect(send).toHaveBeenCalledWith({
        type: "FIRMWARE_UPDATE_FLOW_CLOSED",
        reason: "neverOpened",
      });
      expect(mockCurrentPush).not.toHaveBeenCalled();
      expect(mockPush).not.toHaveBeenCalled();
      expect(selectOsUpdates(store.getState())).toEqual([]);
    },
  );
});

function renderOsUpdate(isDeviceOnboarded = false, scripted = createScriptedTestDevice()) {
  jest.mocked(useDeviceManagementKit).mockReturnValue(scripted.dmk);
  const send = jest.fn();
  const onReconnectRequired = jest.fn();
  const input = {
    device,
    isDeviceOnboarded,
    currentSessionId: scripted.sessionId,
    offerSessionId: scripted.sessionId,
    osVersionFrom: "1.4.0",
    machineState: isDeviceOnboarded ? "postSetupFirmware.firmwareUpdateDelegated" : delegated,
    send,
    onReconnectRequired,
  };
  const { store, rerender } = renderHook(() => useFirmwareUpdateHandoverAdapter(input), {
    innerWrapper,
    overrideInitialState: withFlagOverrides({
      ldmkOsUpdates: { enabled: true },
      deviceOnboardingOsUpdate: { enabled: true },
    }),
  });
  return { scripted, input, send, onReconnectRequired, store, rerender };
}

function returnFromOsUpdate(step: "completed" | "start") {
  const params: DeviceOnboardingNavigatorParamList[ScreenName.DeviceOnboardingOsUpdate] =
    mockCurrentPush.mock.calls[0][1];
  act(() => {
    params.onBackFromUpdate(step);
    mockFocusCallback?.();
  });
}

function renderDelegated(
  send: (event: HostOnboardingEvent) => void,
  {
    isDeviceOnboarded = false,
    onReconnectRequired = jest.fn(),
    currentSessionId = "session-1",
    connectedDevice = device,
  }: {
    isDeviceOnboarded?: boolean;
    onReconnectRequired?: (result: { updated?: boolean }) => void;
    currentSessionId?: string | null;
    connectedDevice?: typeof device;
  } = {},
) {
  const props = { machineState: delegated, currentSessionId, connectedDevice };
  const rendered = renderHook(() =>
    useFirmwareUpdateHandoverAdapter({
      device: props.connectedDevice,
      isDeviceOnboarded,
      machineState: props.machineState,
      currentSessionId: props.currentSessionId,
      send,
      onReconnectRequired,
    }),
  );

  return {
    ...rendered,
    rerender: ({
      machineState,
      currentSessionId,
      connectedDevice,
    }: {
      machineState?: string;
      currentSessionId?: string | null;
      connectedDevice?: typeof device;
    }) => {
      if (machineState !== undefined) props.machineState = machineState;
      if (currentSessionId !== undefined) props.currentSessionId = currentSessionId;
      if (connectedDevice !== undefined) props.connectedDevice = connectedDevice;
      rendered.rerender(undefined);
    },
  };
}

function reportFirmware(
  status: "idle" | "ongoing" | "error" | "no-available-firmware" | "available-firmware",
  nextDeviceInfo: unknown = null,
  nextFirmwareUpdateContext: unknown = null,
) {
  mockFirmwareState(status, nextDeviceInfo, nextFirmwareUpdateContext);
}

function mockFirmwareState(
  status: "idle" | "ongoing" | "error" | "no-available-firmware" | "available-firmware",
  nextDeviceInfo: unknown = null,
  nextFirmwareUpdateContext: unknown = null,
) {
  mockedUseGetLatestAvailableFirmware.mockReturnValue({
    state: {
      status,
      deviceInfo: nextDeviceInfo,
      firmwareUpdateContext: nextFirmwareUpdateContext,
    },
  } as ReturnType<typeof useGetLatestAvailableFirmware>);
}
