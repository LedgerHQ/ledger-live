import {
  unseededExit,
  goBack,
  listeners,
  setRouteParams,
  closeFirmwareHandover,
  useSession,
  send,
  device,
  session,
  checksModel,
  checksOf,
  setupOf,
  nanoX,
  skipFirmwareCheckOf,
  quitOf,
  seededContext,
  returningContext,
  waitingSession,
  resetFunnelMocks,
  recorded,
} from "./funnelTestKit";
import { act, renderHook } from "@tests/test-renderer";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { type KnownDevice } from "@ledgerhq/live-dmk-shared";
import { type State } from "~/reducers/types";
import { type DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import { giveUpAfterPowerOnMs } from "LLM/features/DeviceOnboarding/utils/deviceOff";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";

describe("useDeviceOnboardingFunnelViewModel", () => {
  beforeEach(() => {
    resetFunnelMocks();
  });

  it.each([
    ["the paired device", "paired-id", ["paired-id"]],
    ["the USB device stored without its compatibility prefix", "usb|paired-id", ["paired-id"]],
    ["every known device when the paired one is unknown", "other-id", ["paired-id", "nearby-id"]],
  ])("should connect to %s", (_, pairedDeviceId, expectedIds) => {
    setRouteParams({ pairedDeviceId, wasReadOnlyAtEntry: false });
    useSession.mockReturnValue(session());

    renderHook(() => useDeviceOnboardingFunnelViewModel(), {
      overrideInitialState: (state: State) => ({
        ...state,
        knownDevices: {
          knownDevices: [
            { id: "paired-id", name: "Paired Stax" },
            { id: "nearby-id", name: "Nearby Stax" },
          ] as KnownDevice[],
        },
      }),
    });

    const input = recorded.host;
    expect(input?.knownDevices.map(known => known.id)).toEqual(expectedIds);
    expect(input?.wasReadOnlyAtEntry).toBe(false);
  });

  it.each([
    ["checks.genuineFailed", "GENUINE_CHECK_FAILED", { kind: "unknown" }],
    ["checks.notGenuineSupport", "DEVICE_NOT_GENUINE", { kind: "notGenuine" }],
    ["checks.firmwareCheckFailed", null, { kind: "unknown", fromFirmwareCheck: true }],
  ])("should surface the stopped check in %s", (state, genuineFailureKind, error) => {
    useSession.mockReturnValue(
      session({
        state,
        context: { genuineFailureKind, checksPaused: false } as DeviceOnboardingSession["context"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(checksOf(result.current).error).toEqual(error);
  });

  function snapshotOf(updateAfterSetup: boolean, isGenuine = true) {
    return {
      context: {
        updateAfterSetup,
        isOnboarded: true,
        firmware: null,
        sessionId: "session",
        genuineVerdict: { sessionId: "session", isGenuine },
      },
    } as DeviceOnboardingSession["snapshot"];
  }

  /** An unseeded Nano set up in this run; without a held-back update, a seeded device. */
  function heldBackUpdateSession(state: string, updateAfterSetup: boolean) {
    return session({
      state,
      ...(updateAfterSetup ? { liveDevice: nanoX } : {}),
      context: {
        checksPaused: false,
        onboardedOnEntry: !updateAfterSetup,
        isOnboarded: true,
      } as DeviceOnboardingSession["context"],
      snapshot: snapshotOf(updateAfterSetup),
    });
  }

  it.each(["postSetupFirmware.firmwareUpdateOffered", "checks.firmwareUpdateOffered"])(
    "should offer the held-back update as the last setup stage in %s",
    state => {
      useSession.mockReturnValue(heldBackUpdateSession(state, true));

      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      const setup = setupOf(result.current);
      expect(setup.stage).toMatchObject({ kind: "osCheck", index: 4, total: 5 });
      expect(setup.checks?.state).toBe("updating");
    },
  );

  it.each(["postSetupFirmware.firmwareCheckFailed", "checks.firmwareCheckFailed"])(
    "should let the user skip the failed firmware check after setup in %s",
    state => {
      send.mockClear();
      useSession.mockReturnValue(heldBackUpdateSession(state, true));

      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
      skipFirmwareCheckOf(result.current)?.();

      expect(send).toHaveBeenCalledWith({ type: "SKIP" });
    },
  );

  it.each([
    ["checks.firmwareCheckFailed", false],
    ["checks.genuineFailed", true],
  ])("should not offer to skip in %s when the update after setup is %s", (state, flag) => {
    useSession.mockReturnValue(heldBackUpdateSession(state, flag));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(skipFirmwareCheckOf(result.current)).toBeUndefined();
  });

  function seededDuringSetupSession(updateAfterSetup: boolean, isGenuine = true) {
    return session({
      state: "postSetupFirmware.firmwareUpdateOffered",
      ...(updateAfterSetup ? { liveDevice: nanoX } : {}),
      context: {
        checksPaused: false,
        onboardedOnEntry: false,
        isOnboarded: true,
      } as DeviceOnboardingSession["context"],
      snapshot: snapshotOf(updateAfterSetup, isGenuine),
    });
  }

  it("should end the setup from the close button once only the held-back update is left", () => {
    send.mockClear();
    useSession.mockReturnValue(seededDuringSetupSession(true));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    act(() => quitOf(result.current)?.());

    expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    expect(result.current.quitConfirmation?.isOpen).not.toBe(true);
  });

  it("should end the setup from Android back once only the held-back update is left", () => {
    send.mockClear();
    useSession.mockReturnValue(seededDuringSetupSession(true));
    renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: "QUIT" });
  });

  it("should still ask before leaving once the new session is not genuine", () => {
    send.mockClear();
    useSession.mockReturnValue(seededDuringSetupSession(true, false));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    act(() => quitOf(result.current)?.());

    expect(send).not.toHaveBeenCalledWith({ type: "QUIT" });
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
  });

  it("should close the update handover from Setup once only the held-back update is left", () => {
    send.mockClear();
    closeFirmwareHandover.mockClear();
    useSession.mockReturnValue({
      ...seededDuringSetupSession(true),
      state: "postSetupFirmware.firmwareUpdateDelegated",
    });

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    act(() => quitOf(result.current)?.());

    expect(closeFirmwareHandover).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalledWith({ type: "QUIT" });
  });

  it("should ask to power on over the last setup step, then offer a retry, when the device switches off", () => {
    const connect = jest.fn();
    useSession.mockReturnValue(heldBackUpdateSession("postSetupFirmware.firmwareCheck", true));
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    useSession.mockReturnValue({
      ...heldBackUpdateSession("awaitingSession", true),
      status: "connecting",
      connect,
    });
    rerender(undefined);

    const poweredOff = result.current;
    if (poweredOff.status !== "setup") throw new Error(poweredOff.status);
    expect(poweredOff.setup.stage).toMatchObject({ kind: "osCheck", index: 4, total: 5 });
    expect(connect).toHaveBeenCalledTimes(1);
    expect(poweredOff.setup.connection).toBeNull();
    expect(poweredOff.setup.suspendSheets).toBe(true);
    expect(poweredOff.powerOnSheet).toMatchObject({ deviceModelId: DeviceModelId.nanoX });

    act(() => jest.advanceTimersByTime(giveUpAfterPowerOnMs));

    const gaveUp = result.current;
    if (gaveUp.status !== "setup") throw new Error(gaveUp.status);
    expect(gaveUp.powerOnSheet).toBeNull();
    expect(gaveUp.reconnectSheet?.connection?.state).toBe("failed");

    connect.mockClear();
    act(() => gaveUp.reconnectSheet?.connection?.retry());
    expect(connect).toHaveBeenCalledWith("device-id");
  });

  it("should stop waiting for the updated Nano from Setup's close button without asking", () => {
    const abortFirmwareReconnect = jest.fn();
    send.mockClear();
    useSession.mockReturnValue({
      ...seededDuringSetupSession(true),
      state: "postSetupFirmware.firmwareUpdateDelegated",
    });
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    // The update reboots the device: the machine forgets this session's genuine verdict.
    useSession.mockReturnValue({
      ...seededDuringSetupSession(true),
      state: "awaitingSessionAfterFirmwareUpdate",
      abortFirmwareReconnect,
      snapshot: {
        context: {
          updateAfterSetup: true,
          isOnboarded: true,
          firmware: null,
          sessionId: "session",
          genuineVerdict: null,
          returningFromFirmwareUpdate: true,
        },
      } as DeviceOnboardingSession["snapshot"],
    });
    rerender(undefined);

    expect(setupOf(result.current).stage).toMatchObject({ kind: "osCheck", index: 4 });
    act(() => quitOf(result.current)?.());

    expect(abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    expect(result.current.quitConfirmation?.isOpen).not.toBe(true);
  });

  it("should still ask before leaving an unseeded device without a held-back update", () => {
    send.mockClear();
    useSession.mockReturnValue(seededDuringSetupSession(false));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    act(() => checksOf(result.current).onQuit?.());

    expect(send).not.toHaveBeenCalledWith({ type: "QUIT" });
    expect(checksModel(result.current).quitConfirmation?.isOpen).toBe(true);
  });

  it.each([
    "readingState",
    "legacyFallback",
    "done",
    "syncOffer",
    "deviceLocked",
    "deviceSetup.pin",
  ])("should show synchronizing instead of connecting while the machine is in %s", state => {
    useSession.mockReturnValue(session({ state }));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(checksOf(result.current).state).toBe("synchronizing");
  });

  it("should show the screen the machine already chose without connecting again", () => {
    const connect = jest.fn();
    useSession.mockReturnValue(session({ state: "awaitingStart", connect }));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(connect).not.toHaveBeenCalled();
    expect(checksOf(result.current).state).toBe("idle");
  });

  it("should keep Checks unmounted until a device is connected", () => {
    useSession.mockReturnValue(session({ liveDevice: null, state: "checks.checksIdle" }));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(result.current.status).toBe("connecting");
  });

  it("should reconnect a lost session without restarting onboarding", () => {
    const connect = jest.fn();
    const reset = jest.fn();
    useSession.mockReturnValue(
      session({ state: "awaitingSession", liveDevice: null, connect, reset }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    if (result.current.status !== "failed") throw new Error(result.current.status);

    result.current.onRetry();

    expect(connect).toHaveBeenCalledTimes(1);
    expect(reset).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("should quit the machine when Android back leaves a running check", () => {
    useSession.mockReturnValue(session({ state: "checks.firmwareCheck" }));
    renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    expect(goBack).not.toHaveBeenCalled();
  });

  it("should quit the machine when Android back leaves the firmware offer", () => {
    useSession.mockReturnValue(session({ state: "checks.firmwareUpdateOffered" }));
    renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();
    const back = () =>
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

    back();

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    expect(goBack).not.toHaveBeenCalled();

    recorded.host?.onLeave?.("userQuit", unseededExit);
    back();
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it("should close the firmware handover when Android back happens while it opens", () => {
    useSession.mockReturnValue(session({ state: "checks.firmwareUpdateDelegated" }));
    renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();
    const back = () =>
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

    back();
    back();

    expect(preventDefault).toHaveBeenCalledTimes(2);
    expect(closeFirmwareHandover).toHaveBeenCalledTimes(2);
    expect(send).not.toHaveBeenCalled();
    expect(goBack).not.toHaveBeenCalled();

    recorded.host?.onLeave?.("userQuit", unseededExit);
    back();
    expect(preventDefault).toHaveBeenCalledTimes(2);
  });

  it("should keep blocking Android back until the machine leaves", () => {
    useSession.mockReturnValue(session({ state: "checks.firmwareCheck" }));
    renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();
    const back = () =>
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

    back();
    back();
    expect(preventDefault).toHaveBeenCalledTimes(2);

    recorded.host?.onLeave?.("userQuit", unseededExit);
    back();
    expect(preventDefault).toHaveBeenCalledTimes(2);
  });

  it("should wait for the device on the connecting screen after a completed update", () => {
    const abortFirmwareReconnect = jest.fn();
    useSession.mockReturnValue(
      session({
        state: "awaitingSessionAfterFirmwareUpdate",
        abortFirmwareReconnect,
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    if (result.current.status !== "connecting") throw new Error(result.current.status);

    result.current.onQuit();

    expect(abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    expect(goBack).not.toHaveBeenCalled();
    expect(closeFirmwareHandover).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("should retry without closing the handover when reconnecting after the update fails", () => {
    const connect = jest.fn();
    useSession.mockReturnValue(
      session({
        state: "awaitingSessionAfterFirmwareUpdate",
        error: "Unable to connect to the device",
        connect,
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    if (result.current.status !== "failed") throw new Error(result.current.status);

    connect.mockClear();
    result.current.onRetry();

    expect(connect).toHaveBeenCalledTimes(1);
    expect(closeFirmwareHandover).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("should abort the reconnect when back is pressed while the device is connecting", () => {
    const abortFirmwareReconnect = jest.fn();
    const reset = jest.fn();
    useSession.mockReturnValue(
      session({
        status: "connecting",
        state: "awaitingSessionAfterFirmwareUpdate",
        abortFirmwareReconnect,
        reset,
      }),
    );
    renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

    expect(abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    expect(reset).not.toHaveBeenCalled();
    expect(goBack).not.toHaveBeenCalled();
  });

  it("should leave instead of closing the handover when back is pressed while reconnecting", () => {
    const abortFirmwareReconnect = jest.fn();
    useSession.mockReturnValue(
      session({
        state: "awaitingSessionAfterFirmwareUpdate",
        abortFirmwareReconnect,
      }),
    );
    renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    expect(goBack).not.toHaveBeenCalled();
    expect(closeFirmwareHandover).not.toHaveBeenCalled();
  });

  it("should keep the checks screen up while returning from an OS update", () => {
    useSession.mockReturnValue(
      session({ state: "checks.firmwareUpdateDelegated", context: seededContext() }),
    );

    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(checksOf(result.current).state).toBe("checking");

    for (const state of ["awaitingSessionAfterFirmwareUpdate", "readingState", "routing"]) {
      useSession.mockReturnValue(session({ state, context: returningContext }));
      rerender(undefined);
      expect(result.current.status).toBe("checks");
      expect(checksOf(result.current).state).toBe("checking");
    }

    useSession.mockReturnValue(
      session({ state: "checks.checksSucceeded", context: seededContext() }),
    );
    rerender(undefined);

    expect(checksOf(result.current).state).toBe("succeeded");
  });

  it("should keep the checks screen up when the device locks and unlocks while returning from an OS update", () => {
    useSession.mockReturnValue(session({ state: "readingState", context: returningContext }));

    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    for (const state of ["deviceLocked", "readingState", "routing"]) {
      useSession.mockReturnValue(session({ state, context: returningContext }));
      rerender(undefined);
      expect(result.current.status).toBe("checks");
      expect(checksOf(result.current).state).toBe("checking");
      expect(checksModel(result.current).unlockSheet !== null).toBe(state === "deviceLocked");
    }
  });

  it("should not close the firmware handover from the checks screen once the device unlocks after an OS update", () => {
    useSession.mockReturnValue(session({ state: "readingState", context: returningContext }));

    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    for (const state of ["deviceLocked", "readingState", "routing"]) {
      useSession.mockReturnValue(session({ state, context: returningContext }));
      rerender(undefined);
    }
    act(() => checksOf(result.current).onQuit?.());

    expect(result.current.quitConfirmation?.isOpen).toBe(true);
    expect(closeFirmwareHandover).not.toHaveBeenCalled();
  });

  it("should abort the firmware reconnect from the checks screen", () => {
    const abortFirmwareReconnect = jest.fn();
    useSession.mockReturnValue(
      session({
        state: "awaitingSessionAfterFirmwareUpdate",
        context: returningContext,
        abortFirmwareReconnect,
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    checksOf(result.current).onQuit?.();

    expect(abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    expect(closeFirmwareHandover).not.toHaveBeenCalled();
    expect(result.current.quitConfirmation?.isOpen).toBe(false);
  });

  it("should quit through the confirmation, not abort the reconnect, once a locked device is read again", () => {
    const abortFirmwareReconnect = jest.fn();
    useSession.mockReturnValue(waitingSession({ abortFirmwareReconnect }));
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    for (const state of ["deviceLocked", "readingState"]) {
      useSession.mockReturnValue(
        session({ state, context: returningContext, abortFirmwareReconnect }),
      );
      rerender(undefined);
    }
    act(() => checksOf(result.current).onQuit?.());
    useSession.mockReturnValue(
      session({ state: "routing", context: returningContext, abortFirmwareReconnect }),
    );
    rerender(undefined);

    expect(abortFirmwareReconnect).not.toHaveBeenCalled();
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
  });

  it("should abort the firmware reconnect when back is pressed on the checks screen", () => {
    const abortFirmwareReconnect = jest.fn();
    useSession.mockReturnValue(
      session({
        state: "awaitingSessionAfterFirmwareUpdate",
        context: returningContext,
        abortFirmwareReconnect,
      }),
    );

    renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    expect(closeFirmwareHandover).not.toHaveBeenCalled();
  });

  it("should keep the checks and offer to try again when returning from an OS update fails", () => {
    const connect = jest.fn();
    useSession.mockReturnValue(
      session({
        state: "awaitingSessionAfterFirmwareUpdate",
        error: "Unable to connect to the device",
        context: returningContext,
        connect,
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const model = checksModel(result.current);

    expect(model.checks.state).toBe("checking");
    expect(model.powerOnSheet).toBeNull();
    expect(model.reconnectSheet?.connection?.state).toBe("failed");

    act(() => model.reconnectSheet?.connection?.retry());

    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("should keep the checks, ask to power on and reconnect when the device switches off right after returning from an OS update", () => {
    const connect = jest.fn();
    useSession.mockReturnValue(session({ state: "readingState", context: returningContext }));
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    for (const error of [null, "connection-error"]) {
      useSession.mockReturnValue(
        session({
          state: "awaitingSession",
          status: "connecting",
          error,
          connect,
          context: returningContext,
        }),
      );
      rerender(undefined);

      const switchedOff = checksModel(result.current);
      expect(switchedOff.checks.state).toBe("checking");
      expect(switchedOff.powerOnSheet).not.toBeNull();
    }
    expect(connect).toHaveBeenCalledTimes(1);
    expect(connect).toHaveBeenCalledWith("device-id");

    act(() => {
      jest.advanceTimersByTime(2_000);
    });

    expect(connect).toHaveBeenCalledTimes(2);
  });

  it("should keep the checks and offer to try again on an error that needs the user when the device switches off after returning from an OS update", () => {
    const connect = jest.fn();
    useSession.mockReturnValue(session({ state: "readingState", context: returningContext }));
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    useSession.mockReturnValue(
      session({
        state: "awaitingSession",
        status: "connecting",
        error: "bluetooth-disabled-promptable",
        connect,
        context: returningContext,
      }),
    );
    rerender(undefined);
    const model = checksModel(result.current);

    expect(model.powerOnSheet).toBeNull();
    expect(model.reconnectSheet?.connection?.state).toBe("failed");
    expect(connect).toHaveBeenCalledTimes(1);

    act(() => {
      jest.advanceTimersByTime(10_000);
    });
    expect(connect).toHaveBeenCalledTimes(1);

    act(() => model.reconnectSheet?.connection?.retry());

    expect(connect).toHaveBeenCalledTimes(2);
    expect(connect).toHaveBeenLastCalledWith("device-id");
  });
});
