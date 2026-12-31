import {
  clicks,
  goBack,
  listeners,
  closeFirmwareHandover,
  useSession,
  send,
  device,
  session,
  checksModel,
  checksOf,
  nanoX,
  unseededContext,
  seededMachineContext,
  activeSnapshot,
  resetFunnelMocks,
  recorded,
  setRouteParams,
} from "./funnelTestKit";
import { act, renderHook } from "@tests/test-renderer";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { type DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import { giveUpAfterPowerOnMs } from "LLM/features/DeviceOnboarding/utils/deviceOff";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";

describe("useDeviceOnboardingFunnelViewModel", () => {
  beforeEach(() => {
    resetFunnelMocks();
  });

  describe("when the device switches off during checks", () => {
    const confirmingContext = {
      onboardedOnEntry: true,
      verdictMatchesSession: false,
    } as DeviceOnboardingSession["context"];

    function switchOff(afterSwitchOff: Partial<DeviceOnboardingSession> = {}) {
      const connect = afterSwitchOff.connect ?? jest.fn();
      useSession.mockReturnValue(session({ state: "checks.genuineCheck.running" }));
      const hook = renderHook(() => useDeviceOnboardingFunnelViewModel());
      const poweredOff = (error: string | null = null) => {
        useSession.mockReturnValue(
          session({
            state: "awaitingSession",
            status: "running",
            connect,
            error,
            ...afterSwitchOff,
          }),
        );
        hook.rerender(undefined);
      };
      poweredOff();

      return { ...hook, connect, poweredOff };
    }

    it("should offer to try again 30 seconds after asking to power on, and wait again on retry", () => {
      const connect = jest.fn();
      const { result } = switchOff({ connect });

      act(() => jest.advanceTimersByTime(giveUpAfterPowerOnMs - 1));
      expect(checksModel(result.current).reconnectSheet).toBeNull();
      expect(checksModel(result.current).powerOnSheet).not.toBeNull();

      act(() => jest.advanceTimersByTime(1));
      const gaveUp = checksModel(result.current);
      expect(gaveUp.reconnectSheet?.connection?.state).toBe("failed");
      expect(gaveUp.powerOnSheet).toBeNull();

      connect.mockClear();
      act(() => gaveUp.reconnectSheet?.connection?.retry());
      expect(connect).toHaveBeenCalledWith("device-id");
      expect(checksModel(result.current).powerOnSheet).not.toBeNull();
    });

    it("should show power on and unlock over the checks and reconnect once to the same device", () => {
      const { result, rerender, connect } = switchOff();
      rerender(undefined);

      const poweredOff = checksModel(result.current);
      expect(poweredOff.powerOnSheet).toEqual({
        deviceModelId: DeviceModelId.stax,
        deviceName: "Ledger Stax",
        onQuit: expect.any(Function),
      });
      expect(poweredOff.unlockSheet).toBeNull();
      expect(poweredOff.checks.suspendSheets).toBe(true);
      expect(poweredOff.checks.state).toBe("checking");
      expect(connect).toHaveBeenCalledTimes(1);
      expect(connect).toHaveBeenCalledWith("device-id");
    });

    it("should keep the checks and retry the connection when it fails", () => {
      const { result, connect, poweredOff } = switchOff();

      poweredOff("connection-error");
      expect(connect).toHaveBeenCalledTimes(1);
      act(() => {
        jest.advanceTimersByTime(2_000);
      });

      expect(connect).toHaveBeenCalledTimes(2);
      expect(result.current.status).toBe("checks");
      expect(checksModel(result.current).powerOnSheet).not.toBeNull();
    });

    it("should wait for the user instead of retrying an error that opens a system prompt", () => {
      const { result, connect, poweredOff } = switchOff();

      poweredOff("bluetooth-disabled-promptable");
      act(() => {
        jest.advanceTimersByTime(10_000);
      });

      expect(connect).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe("checks");
    });

    it("should not show the failed screen when the device switches off a second time", () => {
      const { result, connect, poweredOff } = switchOff();
      poweredOff("connection-error");

      poweredOff();

      expect(result.current.status).toBe("checks");
      expect(connect).toHaveBeenCalledTimes(1);
    });

    it("should not hold the checks when the device is being set up", () => {
      const connect = jest.fn();
      const { result } = switchOff({ context: unseededContext(), connect });

      expect(result.current.status).toBe("failed");
      expect(connect).not.toHaveBeenCalled();
    });

    it("should ask to confirm leaving instead of showing the power on sheet", () => {
      const { result } = switchOff({ context: confirmingContext });
      const preventDefault = jest.fn();

      act(() => {
        listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });
      });

      expect(preventDefault).toHaveBeenCalledTimes(1);
      expect(goBack).not.toHaveBeenCalled();
      expect(checksModel(result.current).quitConfirmation?.isOpen).toBe(true);
      expect(checksModel(result.current).powerOnSheet).toBeNull();
    });

    it("should quit the machine from the power on sheet close action", () => {
      const { result } = switchOff();

      act(() => checksModel(result.current).powerOnSheet?.onQuit());

      expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    });

    it("should send close from the power on sheet of a seeded device", () => {
      const { result } = switchOff({ snapshot: activeSnapshot(seededMachineContext()) });

      act(() => checksModel(result.current).powerOnSheet?.onQuit());

      expect(clicks()).toEqual(["close"]);
    });

    it("should ask to confirm from the power on sheet close action when leaving needs confirmation", () => {
      const { result } = switchOff({ context: confirmingContext });

      act(() => checksModel(result.current).powerOnSheet?.onQuit());

      expect(send).not.toHaveBeenCalled();
      expect(checksModel(result.current).quitConfirmation?.isOpen).toBe(true);
      expect(checksModel(result.current).powerOnSheet).toBeNull();
    });

    it("should quit the machine when Android back leaves without confirmation", () => {
      switchOff();
      const preventDefault = jest.fn();

      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

      expect(preventDefault).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    });
  });

  it("should drop the locked screen when the connection is lost", () => {
    const firmware = {
      firmwareVersion: "1.0.0",
      availableFirmwareVersion: "1.1.0",
      checksPaused: false,
    } as DeviceOnboardingSession["context"];
    useSession.mockReturnValue(
      session({ state: "checks.firmwareUpdateOffered", context: firmware }),
    );
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    useSession.mockReturnValue(session({ state: "deviceLocked", context: firmware }));
    rerender(undefined);
    useSession.mockReturnValue(session({ state: "awaitingSession", liveDevice: null }));
    rerender(undefined);

    expect(result.current.status).toBe("failed");

    useSession.mockReturnValue(session({ state: "deviceLocked", context: null }));
    rerender(undefined);

    const locked = checksModel(result.current);
    expect(locked.checks.state).toBe("synchronizing");
    expect(locked.checks.update).toBeNull();
    expect(locked.unlockSheet).toEqual({
      deviceModelId: DeviceModelId.stax,
      deviceName: "Ledger Stax",
    });
  });

  it("should show the reconnected device when it locks before its session is ready", () => {
    const firmware = {
      firmwareVersion: "1.0.0",
      availableFirmwareVersion: "1.1.0",
      checksPaused: false,
    } as DeviceOnboardingSession["context"];
    useSession.mockReturnValue(
      session({ state: "checks.firmwareUpdateOffered", context: firmware }),
    );
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    useSession.mockReturnValue(session({ state: "deviceLocked", context: firmware }));
    rerender(undefined);
    useSession.mockReturnValue(session({ state: "awaitingSession", liveDevice: null }));
    rerender(undefined);

    const reconnected = {
      deviceId: "other-device",
      deviceName: "Nano X",
      modelId: DeviceModelId.nanoX,
      wired: false,
    };
    useSession.mockReturnValue(session({ state: "deviceLocked", liveDevice: reconnected }));
    rerender(undefined);

    const locked = checksModel(result.current);
    expect(locked.checks.device.deviceId).toBe("other-device");
    expect(locked.checks.state).toBe("synchronizing");
    expect(locked.unlockSheet).toEqual({
      deviceModelId: DeviceModelId.nanoX,
      deviceName: "Nano X",
    });
  });

  it("should keep the locked screen's close when the device locks during a check", () => {
    useSession.mockReturnValue(session({ state: "checks.firmwareUpdateDelegated" }));
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    useSession.mockReturnValue(session({ state: "deviceLocked" }));
    rerender(undefined);

    checksOf(result.current).onQuit?.();

    expect(closeFirmwareHandover).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
  });

  it("should hide the firmware offer while the device is locked", () => {
    useSession.mockReturnValue(
      session({
        state: "deviceLocked",
        context: {
          firmwareVersion: "1.0.0",
          availableFirmwareVersion: "1.1.0",
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const checks = checksOf(result.current);

    expect(checks.state).toBe("synchronizing");
    expect(checks.update).toBeNull();
    expect(checks.suspendSheets).toBe(true);
    expect(checksModel(result.current).unlockSheet).toEqual({
      deviceModelId: DeviceModelId.stax,
      deviceName: "Ledger Stax",
    });
  });

  it("should quit the machine when closing while the device is locked", () => {
    const reset = jest.fn();
    useSession.mockReturnValue(session({ state: "deviceLocked", reset }));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    checksOf(result.current).onQuit?.();

    expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    expect(reset).not.toHaveBeenCalled();
    expect(goBack).not.toHaveBeenCalled();
  });

  it("should leave the funnel when closing before the machine has a state", () => {
    const reset = jest.fn();
    useSession.mockReturnValue(
      session({ status: "connecting", state: null, liveDevice: null, reset }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    if (result.current.status !== "connecting") throw new Error(result.current.status);

    result.current.onQuit();

    expect(reset).toHaveBeenCalledTimes(1);
    expect(goBack).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
  });

  it("should leave the funnel when Android back happens before the machine starts", () => {
    const reset = jest.fn();
    useSession.mockReturnValue(
      session({ status: "connecting", state: null, liveDevice: null, reset }),
    );
    renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "POP" } } });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
    expect(goBack).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
  });

  it("should let the machine reset the navigation when onboarding completes", () => {
    useSession.mockReturnValue(session({ state: "checks.firmwareCheck" }));
    renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "RESET" } } });

    expect(preventDefault).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("should offer a way out when the connection fails", () => {
    const reset = jest.fn();
    const connect = jest.fn();
    useSession.mockReturnValue(
      session({ liveDevice: null, state: null, error: "no-known-device", reset, connect }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    if (result.current.status !== "failed") throw new Error(result.current.status);

    result.current.onRetry();
    expect(reset).toHaveBeenCalledTimes(1);
    expect(connect).toHaveBeenCalledTimes(1);

    result.current.onQuit();
    expect(goBack).toHaveBeenCalledTimes(1);
  });

  it.each(["checks.firmwareCheck", "checks.firmwareUpdateOffered", "checks.checksSucceeded"])(
    "should quit from %s by sending QUIT",
    state => {
      useSession.mockReturnValue(
        session({
          state,
          context: {
            firmwareVersion: "1.0.0",
            availableFirmwareVersion: "1.1.0",
            checksPaused: false,
          } as DeviceOnboardingSession["context"],
        }),
      );

      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
      const checks = checksOf(result.current);

      checks.onQuit?.();

      expect(send).toHaveBeenCalledWith({ type: "QUIT" });
      expect(checks.update).toEqual({ current: "1.0.0", available: "1.1.0" });
    },
  );

  it("should resume the machine when the lost session is ready again", () => {
    useSession.mockReturnValue(
      session({
        state: "awaitingSession",
        liveDevice: null,
        sendableEvents: [
          { event: { type: "SESSION_READY" } },
        ] as DeviceOnboardingSession["sendableEvents"],
      }),
    );

    renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(send).toHaveBeenCalledWith({ type: "SESSION_READY" });
  });

  it("should resume a paused check with RETRY", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.checksIdle",
        context: { checksPaused: true } as DeviceOnboardingSession["context"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    checksOf(result.current).onStart();

    expect(send).toHaveBeenCalledWith({ type: "RETRY" });
  });

  it("should close a failed check with CLOSE", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.genuineFailed",
        context: {
          genuineFailureKind: "GENUINE_CHECK_REFUSED",
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    checksOf(result.current).onCloseSheet();

    expect(send).toHaveBeenCalledWith({ type: "CLOSE" });
  });

  it("should send RETRY when continuing setup from checks.genuineFailed after a network error", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.genuineFailed",
        context: {
          onboardedOnEntry: true,
          genuineFailureKind: "SECURE_CHANNEL_LOST",
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    act(() => checksOf(result.current).onQuit?.());
    expect(result.current.quitConfirmation?.isOpen).toBe(true);

    act(() => result.current.quitConfirmation?.onContinue());

    expect(result.current.quitConfirmation?.isOpen).toBe(false);
    expect(send).toHaveBeenCalledWith({ type: "RETRY" });
  });

  it("should forward each checks action as the event the machine already understands", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.genuineCheck.awaitingApproval",
        context: {
          genuineFailureKind: "GENUINE_CHECK_REFUSED",
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const checks = checksOf(result.current);

    checks.onStart();
    checks.onRetry();
    checks.onAcceptUpdate();
    checks.onDeclineUpdate();

    expect(send.mock.calls).toEqual([
      [{ type: "CONTINUE" }],
      [{ type: "RETRY" }],
      [{ type: "USER_ACCEPT" }],
      [{ type: "USER_DECLINE" }],
    ]);
    expect(checks.state).toBe("awaitingAllow");
    expect(checks.error).toBeNull();
    expect(recorded.host?.wasReadOnlyAtEntry).toBe(true);
  });

  it("should keep the success screen up while a seeded device leaves for Ledger Sync", () => {
    useSession.mockReturnValue(
      session({
        state: "syncOffer",
        status: "exited",
        context: {
          onboardedOnEntry: true,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const checks = checksOf(result.current);

    expect(checks.state).toBe("succeeded");
    expect(checks.onContinue).toBeUndefined();
  });

  it("should show synchronizing when an unseeded device leaves for Ledger Sync", () => {
    useSession.mockReturnValue(
      session({
        state: "syncOffer",
        status: "exited",
        context: {
          onboardedOnEntry: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(checksOf(result.current).state).toBe("synchronizing");
  });

  describe("locked at startup and unplugged", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should show the power on sheet and reconnect without a failed frame when unplugged from deviceLocked", () => {
      const connect = jest.fn();
      const statuses: string[] = [];
      useSession.mockReturnValue(session({ state: "deviceLocked", context: null, connect }));
      const { result, rerender } = renderHook(() => {
        const model = useDeviceOnboardingFunnelViewModel();
        statuses.push(model.status);
        return model;
      });

      useSession.mockReturnValue(session({ state: "awaitingSession", context: null, connect }));
      rerender(undefined);

      expect(statuses).not.toContain("failed");
      const poweredOff = checksModel(result.current);
      expect(poweredOff.checks.state).toBe("synchronizing");
      expect(poweredOff.unlockSheet).toBeNull();
      expect(poweredOff.powerOnSheet).toEqual({
        deviceModelId: DeviceModelId.stax,
        deviceName: "Ledger Stax",
        onQuit: expect.any(Function),
      });
      expect(connect).toHaveBeenCalledTimes(1);
      expect(connect).toHaveBeenCalledWith("device-id");
    });

    it.each([
      { states: ["deviceBusy", "deviceLocked"] },
      { states: ["deviceLocked", "readingState", "deviceBusy"] },
    ])("should reconnect after a drop following $states", ({ states }) => {
      const connect = jest.fn();
      useSession.mockReturnValue(session({ state: "readingState", connect }));
      const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      for (const state of states) {
        useSession.mockReturnValue(session({ state, connect }));
        rerender(undefined);
        expect(Boolean(result.current.continueOnDevice)).toBe(state === "deviceBusy");
        expect(Boolean(checksModel(result.current).unlockSheet)).toBe(state === "deviceLocked");
      }

      useSession.mockReturnValue(session({ state: "awaitingSession", connect }));
      rerender(undefined);
      expect(result.current.continueOnDevice).toBeUndefined();
      expect(checksModel(result.current).powerOnSheet).not.toBeNull();
      expect(connect).toHaveBeenCalledWith("device-id");
    });

    it("should recover without a failed frame when readingState renders before deviceLocked", () => {
      const connect = jest.fn();
      const statuses: string[] = [];
      useSession.mockReturnValue(session({ state: "readingState", context: null, connect }));
      const { result, rerender } = renderHook(() => {
        const model = useDeviceOnboardingFunnelViewModel();
        statuses.push(model.status);
        return model;
      });

      useSession.mockReturnValue(session({ state: "deviceLocked", context: null, connect }));
      rerender(undefined);
      useSession.mockReturnValue(session({ state: "awaitingSession", context: null, connect }));
      rerender(undefined);

      expect(statuses).not.toContain("failed");
      const poweredOff = checksModel(result.current);
      expect(poweredOff.checks.state).toBe("synchronizing");
      expect(poweredOff.unlockSheet).toBeNull();
      expect(poweredOff.powerOnSheet).not.toBeNull();
      expect(connect).toHaveBeenCalledTimes(1);
      expect(connect).toHaveBeenCalledWith("device-id");
    });

    it("should swap powerOnSheet back to unlockSheet without a failed frame when replugged while still locked", () => {
      const connect = jest.fn();
      const statuses: string[] = [];
      useSession.mockReturnValue(session({ state: "deviceLocked", context: null, connect }));
      const { result, rerender } = renderHook(() => {
        const model = useDeviceOnboardingFunnelViewModel();
        statuses.push(model.status);
        return model;
      });

      useSession.mockReturnValue(session({ state: "awaitingSession", context: null, connect }));
      rerender(undefined);
      useSession.mockReturnValue(session({ state: "deviceLocked", context: null, connect }));
      rerender(undefined);

      expect(statuses).not.toContain("failed");
      const locked = checksModel(result.current);
      expect(locked.checks.state).toBe("synchronizing");
      expect(locked.powerOnSheet).toBeNull();
      expect(locked.unlockSheet).toEqual({
        deviceModelId: DeviceModelId.stax,
        deviceName: "Ledger Stax",
      });
    });

    it("should resume cleanly into seeded checks when replugged and unlocked", () => {
      const connect = jest.fn();
      useSession.mockReturnValue(session({ state: "deviceLocked", context: null, connect }));
      const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      useSession.mockReturnValue(session({ state: "awaitingSession", context: null, connect }));
      rerender(undefined);
      useSession.mockReturnValue(session({ state: "readingState", context: null, connect }));
      rerender(undefined);
      expect(checksModel(result.current).powerOnSheet).toBeNull();
      expect(checksModel(result.current).unlockSheet).toBeNull();

      useSession.mockReturnValue(
        session({
          state: "checks.checksIdle",
          context: { onboardedOnEntry: true } as DeviceOnboardingSession["context"],
          connect,
        }),
      );
      rerender(undefined);

      const resumed = checksModel(result.current);
      expect(resumed.checks.state).toBe("checking");
      expect(resumed.powerOnSheet).toBeNull();
      expect(resumed.unlockSheet).toBeNull();
    });

    it("should transition cleanly to unseeded intro when replugged and resolved as unseeded", () => {
      const connect = jest.fn();
      const statuses: string[] = [];
      useSession.mockReturnValue(session({ state: "deviceLocked", context: null, connect }));
      const { result, rerender } = renderHook(() => {
        const model = useDeviceOnboardingFunnelViewModel();
        statuses.push(model.status);
        return model;
      });

      useSession.mockReturnValue(session({ state: "awaitingSession", context: null, connect }));
      rerender(undefined);
      useSession.mockReturnValue(
        session({
          state: "awaitingStart",
          context: { onboardedOnEntry: false } as DeviceOnboardingSession["context"],
          connect,
        }),
      );
      rerender(undefined);

      expect(statuses).not.toContain("failed");
      expect(result.current.status).toBe("unseededIntroKaraoke");
    });

    it("should show the reconnect sheet after 30 s and restart the wait on retry", () => {
      const connect = jest.fn();
      useSession.mockReturnValue(session({ state: "deviceLocked", context: null, connect }));
      const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      useSession.mockReturnValue(session({ state: "awaitingSession", context: null, connect }));
      rerender(undefined);

      act(() => {
        jest.advanceTimersByTime(30_000);
      });

      const timedOut = checksModel(result.current);
      expect(timedOut.powerOnSheet).toBeNull();
      expect(timedOut.reconnectSheet?.connection?.state).toBe("failed");

      connect.mockClear();
      act(() => {
        timedOut.reconnectSheet?.connection?.retry();
      });

      expect(connect).toHaveBeenCalledWith("device-id");
      expect(checksModel(result.current).reconnectSheet).toBeNull();
      expect(checksModel(result.current).powerOnSheet).not.toBeNull();
    });

    it("should quit the machine without confirmation when closed while off from startup lock", () => {
      const connect = jest.fn();
      useSession.mockReturnValue(session({ state: "deviceLocked", context: null, connect }));
      const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      useSession.mockReturnValue(session({ state: "awaitingSession", context: null, connect }));
      rerender(undefined);

      act(() => checksModel(result.current).powerOnSheet?.onQuit());

      expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    });

    describe("dropped from the pairing screen", () => {
      it("should show the power on sheet and reconnect on the first frame when seeded with the lock", () => {
        const connect = jest.fn();
        const statuses: string[] = [];
        setRouteParams({ wasReadOnlyAtEntry: true, lockedAtStartup: true });
        useSession.mockReturnValue(session({ state: "awaitingSession", context: null, connect }));
        const { result } = renderHook(() => {
          const model = useDeviceOnboardingFunnelViewModel();
          statuses.push(model.status);
          return model;
        });

        expect(statuses).not.toContain("failed");
        expect(checksModel(result.current).powerOnSheet).not.toBeNull();
        expect(connect).toHaveBeenCalledTimes(1);
        expect(connect).toHaveBeenCalledWith("device-id");
      });

      it("should still show failed when the funnel mounts at awaitingSession without the lock", () => {
        useSession.mockReturnValue(session({ state: "awaitingSession", context: null }));

        const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

        expect(result.current.status).toBe("failed");
      });

      it("should still show failed when the seeded funnel has no live device", () => {
        setRouteParams({ wasReadOnlyAtEntry: true, lockedAtStartup: true });
        useSession.mockReturnValue(
          session({ state: "awaitingSession", context: null, liveDevice: null }),
        );

        const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

        expect(result.current.status).toBe("failed");
      });

      it("should still show failed when the device was set up unseeded", () => {
        setRouteParams({ wasReadOnlyAtEntry: true, lockedAtStartup: true });
        useSession.mockReturnValue(
          session({
            state: "awaitingSession",
            context: { onboardedOnEntry: false } as DeviceOnboardingSession["context"],
          }),
        );

        const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

        expect(result.current.status).toBe("failed");
      });

      it("should read the lock only when the funnel mounts", () => {
        const connect = jest.fn();
        useSession.mockReturnValue(session({ state: "awaitingSession", context: null, connect }));
        const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());
        expect(result.current.status).toBe("failed");

        setRouteParams({ wasReadOnlyAtEntry: true, lockedAtStartup: true });
        rerender(undefined);

        expect(result.current.status).toBe("failed");
        expect(connect).not.toHaveBeenCalled();
      });
    });
  });
});
