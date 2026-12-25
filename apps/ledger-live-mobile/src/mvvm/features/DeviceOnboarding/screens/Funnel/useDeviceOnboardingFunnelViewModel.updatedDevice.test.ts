import {
  closeFirmwareHandover,
  listeners,
  useSession,
  send,
  device,
  session,
  checksModel,
  checksOf,
  unseededContext,
  returningContext,
  waitingSession,
  resetFunnelMocks,
} from "./funnelTestKit";
import { act, renderHook } from "@tests/test-renderer";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { type DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import {
  giveUpAfterPowerOnMs,
  powerOnAfterUpdateDelayMs,
} from "LLM/features/DeviceOnboarding/utils/deviceOff";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";

describe("useDeviceOnboardingFunnelViewModel", () => {
  beforeEach(() => {
    resetFunnelMocks();
  });

  describe("when the updated device takes long to come back", () => {
    it("should keep the checks screen without a sheet during the first 20 seconds", () => {
      useSession.mockReturnValue(waitingSession());
      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      act(() => jest.advanceTimersByTime(powerOnAfterUpdateDelayMs - 1));

      expect(checksModel(result.current).powerOnSheet).toBeNull();
      expect(checksOf(result.current).state).toBe("checking");
    });

    it("should ask to power on and unlock over the checks after 20 seconds, and abort the reconnect on quit", () => {
      const abortFirmwareReconnect = jest.fn();
      useSession.mockReturnValue(waitingSession({ abortFirmwareReconnect }));
      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      act(() => jest.advanceTimersByTime(powerOnAfterUpdateDelayMs));

      const waiting = checksModel(result.current);
      expect(waiting.checks.state).toBe("checking");
      expect(waiting.checks.suspendSheets).toBe(true);
      expect(waiting.powerOnSheet).toEqual({
        deviceModelId: DeviceModelId.stax,
        deviceName: "Ledger Stax",
        onQuit: expect.any(Function),
      });

      act(() => waiting.powerOnSheet?.onQuit());

      expect(abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    });

    it("should offer to try again 30 seconds after asking to power on, and wait again on retry", () => {
      const connect = jest.fn();
      useSession.mockReturnValue(waitingSession({ connect }));
      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      act(() => jest.advanceTimersByTime(powerOnAfterUpdateDelayMs));
      act(() => jest.advanceTimersByTime(giveUpAfterPowerOnMs - 1));
      expect(checksModel(result.current).reconnectSheet).toBeNull();
      expect(checksModel(result.current).powerOnSheet).not.toBeNull();

      act(() => jest.advanceTimersByTime(1));
      const gaveUp = checksModel(result.current);
      expect(gaveUp.reconnectSheet?.connection?.state).toBe("failed");
      expect(gaveUp.powerOnSheet).toBeNull();

      act(() => gaveUp.reconnectSheet?.connection?.retry());
      expect(connect).toHaveBeenCalledTimes(1);
      expect(connect).toHaveBeenLastCalledWith();
      expect(checksModel(result.current).reconnectSheet).toBeNull();
      expect(checksModel(result.current).powerOnSheet).not.toBeNull();

      act(() => jest.advanceTimersByTime(giveUpAfterPowerOnMs));
      expect(checksModel(result.current).reconnectSheet?.connection?.state).toBe("failed");
    });

    it("should abort the reconnect when quitting from the try again sheet", () => {
      const abortFirmwareReconnect = jest.fn();
      useSession.mockReturnValue(waitingSession({ abortFirmwareReconnect }));
      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
      act(() => jest.advanceTimersByTime(powerOnAfterUpdateDelayMs));
      act(() => jest.advanceTimersByTime(giveUpAfterPowerOnMs));

      act(() => checksModel(result.current).reconnectSheet?.onQuit?.());

      expect(abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    });

    it("should offer to try again 30 seconds after the device switched off right after returning", () => {
      useSession.mockReturnValue(session({ state: "readingState", context: returningContext }));
      const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());
      useSession.mockReturnValue(
        session({ state: "awaitingSession", status: "connecting", context: returningContext }),
      );
      rerender(undefined);
      expect(checksModel(result.current).powerOnSheet).not.toBeNull();

      act(() => jest.advanceTimersByTime(giveUpAfterPowerOnMs));

      expect(checksModel(result.current).reconnectSheet?.connection?.state).toBe("failed");
      expect(checksModel(result.current).powerOnSheet).toBeNull();
    });

    it("should drop the sheet once the device is read again", () => {
      useSession.mockReturnValue(waitingSession());
      const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());
      act(() => jest.advanceTimersByTime(powerOnAfterUpdateDelayMs));

      useSession.mockReturnValue(session({ state: "readingState", context: returningContext }));
      rerender(undefined);

      expect(checksModel(result.current).powerOnSheet).toBeNull();
    });

    it("should toggle confirmation on Android back without aborting the unseeded reconnect", () => {
      const waiting = waitingSession({
        context: unseededContext({ returningFromFirmwareUpdate: true }),
      });
      useSession.mockReturnValue(waiting);
      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
      const preventDefault = jest.fn();
      const back = () =>
        listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

      act(back);
      expect(result.current.quitConfirmation?.isOpen).toBe(true);
      act(back);
      expect(result.current.quitConfirmation?.isOpen).toBe(false);
      expect(preventDefault).toHaveBeenCalledTimes(2);
      expect(waiting.abortFirmwareReconnect).not.toHaveBeenCalled();
      expect(send).not.toHaveBeenCalledWith({ type: "QUIT" });
    });

    it("should abort the unseeded reconnect only once after confirming quit from the retry sheet", () => {
      const waiting = waitingSession({
        context: unseededContext({ returningFromFirmwareUpdate: true }),
        error: "Unable to reconnect to the device",
      });
      useSession.mockReturnValue(waiting);
      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
      const model = result.current;
      if (model.status !== "setup") throw new Error(model.status);

      act(() => model.reconnectSheet?.onQuit?.());
      expect(result.current.quitConfirmation?.isOpen).toBe(true);
      expect(waiting.abortFirmwareReconnect).not.toHaveBeenCalled();

      act(() => {
        result.current.quitConfirmation?.onLeave();
        result.current.quitConfirmation?.onLeave();
      });
      expect(waiting.abortFirmwareReconnect).toHaveBeenCalledTimes(1);
      expect(send).not.toHaveBeenCalledWith({ type: "QUIT" });
    });

    it("should wait silently on unseeded checks and offer a retry on timeout", () => {
      const connect = jest.fn();
      useSession.mockReturnValue(
        session({
          state: "awaitingSessionAfterFirmwareUpdate",
          context: unseededContext({ returningFromFirmwareUpdate: true }),
          connect,
        }),
      );
      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      act(() => jest.advanceTimersByTime(powerOnAfterUpdateDelayMs));
      expect(result.current).toMatchObject({
        status: "setup",
        setup: { stage: { kind: "checks", indicator: "loading" } },
        powerOnSheet: null,
        reconnectSheet: null,
      });
      expect(connect).not.toHaveBeenCalled();
      act(() => jest.advanceTimersByTime(giveUpAfterPowerOnMs));

      const model = result.current;
      if (model.status !== "setup") throw new Error(model.status);
      expect(model.reconnectSheet?.connection?.state).toBe("failed");
      act(() => model.reconnectSheet?.connection?.retry());
      expect(connect).toHaveBeenCalledTimes(1);
      expect(result.current).toMatchObject({ status: "setup", reconnectSheet: null });
    });

    it("should show a connection failure over unseeded checks without waiting for the timeout", () => {
      useSession.mockReturnValue(
        session({
          state: "awaitingSessionAfterFirmwareUpdate",
          context: unseededContext({ returningFromFirmwareUpdate: true }),
          error: "Unable to reconnect to the device",
        }),
      );
      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      expect(result.current).toMatchObject({
        status: "setup",
        setup: { stage: { kind: "checks" } },
        reconnectSheet: { connection: { state: "failed" } },
      });
    });
  });

  it("should close the firmware handover from the waiting screen", () => {
    useSession.mockReturnValue(session({ state: "checks.firmwareUpdateDelegated" }));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const checks = checksOf(result.current);

    expect(checks.state).toBe("checking");
    checks.onQuit?.();

    expect(closeFirmwareHandover).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
  });

  it("should keep the screen under the unlock sheet when the device locks", () => {
    const firmware = {
      firmwareVersion: "1.0.0",
      availableFirmwareVersion: "1.1.0",
      checksPaused: false,
    } as DeviceOnboardingSession["context"];
    useSession.mockReturnValue(
      session({ state: "checks.firmwareUpdateOffered", context: firmware }),
    );
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(checksOf(result.current).state).toBe("updating");
    expect(checksModel(result.current).unlockSheet).toBeNull();

    useSession.mockReturnValue(session({ state: "deviceLocked", context: firmware }));
    rerender(undefined);

    const locked = checksModel(result.current);
    expect(locked.checks.state).toBe("updating");
    expect(locked.checks.update).toEqual({ current: "1.0.0", available: "1.1.0" });
    expect(locked.checks.suspendSheets).toBe(true);
    expect(locked.unlockSheet).toEqual({
      deviceModelId: DeviceModelId.stax,
      deviceName: "Ledger Stax",
    });

    useSession.mockReturnValue(session({ state: "readingState", context: firmware }));
    rerender(undefined);

    const reading = checksModel(result.current);
    expect(reading.checks.state).toBe("updating");
    expect(reading.checks.suspendSheets).toBe(true);
    expect(reading.unlockSheet).toBeNull();

    useSession.mockReturnValue(session({ state: "checks.checksSucceeded", context: firmware }));
    rerender(undefined);

    expect(checksOf(result.current).state).toBe("succeeded");
    expect(checksModel(result.current).unlockSheet).toBeNull();
  });
});
