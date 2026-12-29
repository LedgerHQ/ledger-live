import { act, renderHook } from "@testing-library/react";
import { useFunnelQuitCore, type FunnelQuitCoreInput } from "./useFunnelQuitCore";

function makeInput(overrides: Partial<FunnelQuitCoreInput> = {}): FunnelQuitCoreInput {
  return {
    state: "checks.checksIdle",
    genuineFailureKind: null,
    confirmsQuit: true,
    send: jest.fn(() => true),
    leaveFirmwareReconnect: jest.fn(),
    closeFirmwareHandover: jest.fn(),
    onLeaveFinished: jest.fn(),
    onFallbackLeave: jest.fn(),
    ...overrides,
  };
}

describe("useFunnelQuitCore", () => {
  describe("quitMachine", () => {
    it("calls onLeaveFinished without sending QUIT when state is done", () => {
      const input = makeInput({ state: "done" });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.quitMachine());

      expect(input.onLeaveFinished).toHaveBeenCalledTimes(1);
      expect(input.send).not.toHaveBeenCalled();
      expect(input.onFallbackLeave).not.toHaveBeenCalled();
    });

    it("calls onFallbackLeave without sending QUIT when state is null", () => {
      const input = makeInput({ state: null });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.quitMachine());

      expect(input.onFallbackLeave).toHaveBeenCalledTimes(1);
      expect(input.send).not.toHaveBeenCalled();
      expect(input.onLeaveFinished).not.toHaveBeenCalled();
    });

    it("sends QUIT and skips fallback when the machine accepts it", () => {
      const input = makeInput({ state: "awaitingSession", send: jest.fn(() => true) });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.quitMachine());

      expect(input.send).toHaveBeenCalledWith({ type: "QUIT" });
      expect(input.onFallbackLeave).not.toHaveBeenCalled();
    });

    it("sends QUIT and falls back when the machine rejects it", () => {
      const input = makeInput({ state: "exitOnboarding", send: jest.fn(() => false) });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.quitMachine());

      expect(input.send).toHaveBeenCalledWith({ type: "QUIT" });
      expect(input.onFallbackLeave).toHaveBeenCalledTimes(1);
    });

    it("ignores a second quitMachine call before rerender and resets the guard on state change", () => {
      const send = jest
        .fn<boolean, [{ type: "QUIT" | "RETRY" }]>()
        .mockReturnValueOnce(true)
        .mockReturnValueOnce(false);
      const input = makeInput({ state: "awaitingSession", send });
      const { result, rerender } = renderHook(props => useFunnelQuitCore(props), {
        initialProps: input,
      });

      act(() => {
        result.current.quitMachine();
        result.current.quitMachine();
      });

      expect(send).toHaveBeenCalledTimes(1);
      expect(input.onFallbackLeave).not.toHaveBeenCalled();

      rerender({ ...input, state: "checks.checksIdle" });
      act(() => result.current.quitMachine());

      expect(send).toHaveBeenCalledTimes(2);
      expect(input.onFallbackLeave).toHaveBeenCalledTimes(1);
    });
  });

  describe("confirmation dialog and leaveWithoutSaving", () => {
    it("should stop a pending firmware reconnect only once on confirmed exit", () => {
      const input = makeInput({ state: "awaitingSessionAfterFirmwareUpdate" });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.requestQuit());
      expect(input.leaveFirmwareReconnect).not.toHaveBeenCalled();
      act(() => {
        result.current.leaveWithoutSaving();
        result.current.leaveWithoutSaving();
      });
      expect(input.leaveFirmwareReconnect).toHaveBeenCalledTimes(1);
      expect(input.send).not.toHaveBeenCalled();
    });

    it("should quit normally if the device reconnects before the user confirms", () => {
      const input = makeInput({ state: "awaitingSessionAfterFirmwareUpdate" });
      const { result, rerender } = renderHook(useFunnelQuitCore, { initialProps: input });

      act(() => result.current.requestQuit());
      rerender({ ...input, state: "readingState" });
      act(() => result.current.leaveWithoutSaving());
      expect(input.send).toHaveBeenCalledWith({ type: "QUIT" });
      expect(input.leaveFirmwareReconnect).not.toHaveBeenCalled();
    });

    it("opens on requestQuit and closes on continueSetup", () => {
      const input = makeInput();
      const { result } = renderHook(() => useFunnelQuitCore(input));

      expect(result.current.quitConfirmationOpen).toBe(false);

      act(() => result.current.requestQuit());
      expect(result.current.quitConfirmationOpen).toBe(true);

      act(() => result.current.continueSetup());
      expect(result.current.quitConfirmationOpen).toBe(false);
    });

    it("closes automatically when confirmsQuit turns false", () => {
      const input = makeInput({ confirmsQuit: true });
      const { result, rerender } = renderHook(props => useFunnelQuitCore(props), {
        initialProps: input,
      });

      act(() => result.current.requestQuit());
      expect(result.current.quitConfirmationOpen).toBe(true);

      rerender({ ...input, confirmsQuit: false });
      expect(result.current.quitConfirmationOpen).toBe(false);
    });

    it("guards against sending QUIT twice and resets the guard on requestQuit", () => {
      const input = makeInput({ send: jest.fn(() => true) });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.requestQuit());
      act(() => {
        result.current.leaveWithoutSaving();
        result.current.leaveWithoutSaving();
      });

      expect(input.send).toHaveBeenCalledTimes(1);
      expect(result.current.quitConfirmationOpen).toBe(false);

      act(() => result.current.requestQuit());
      act(() => result.current.leaveWithoutSaving());

      expect(input.send).toHaveBeenCalledTimes(2);
    });

    it("closes the firmware handover before sending QUIT when delegated", () => {
      const order: string[] = [];
      const closeFirmwareHandover = jest.fn(() => {
        order.push("closeHandover");
      });
      const send = jest.fn(() => {
        order.push("sendQuit");
        return true;
      });
      const input = makeInput({
        state: "checks.firmwareUpdateDelegated",
        closeFirmwareHandover,
        send,
      });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.leaveWithoutSaving());

      expect(order).toEqual(["closeHandover", "sendQuit"]);
      expect(input.onFallbackLeave).not.toHaveBeenCalled();
    });

    it("falls back when leaveWithoutSaving sends a rejected QUIT", () => {
      const input = makeInput({ state: "checks.checksIdle", send: jest.fn(() => false) });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.leaveWithoutSaving());

      expect(input.send).toHaveBeenCalledWith({ type: "QUIT" });
      expect(input.onFallbackLeave).toHaveBeenCalledTimes(1);
    });

    it("calls onLeaveFinished when leaveWithoutSaving runs in done state", () => {
      const input = makeInput({ state: "done" });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.leaveWithoutSaving());

      expect(input.onLeaveFinished).toHaveBeenCalledTimes(1);
      expect(input.send).not.toHaveBeenCalled();
    });

    it("calls onFallbackLeave when leaveWithoutSaving runs with null state", () => {
      const input = makeInput({ state: null });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.leaveWithoutSaving());

      expect(input.onFallbackLeave).toHaveBeenCalledTimes(1);
      expect(input.send).not.toHaveBeenCalled();
    });
  });

  describe("continueSetup", () => {
    it("should retry once when continuing after a genuine check network error", () => {
      const input = makeInput({
        state: "checks.genuineFailed",
        genuineFailureKind: "SECURE_CHANNEL_LOST",
      });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.requestQuit());
      expect(result.current.quitConfirmationOpen).toBe(true);

      act(() => result.current.continueSetup());

      expect(result.current.quitConfirmationOpen).toBe(false);
      expect(input.send).toHaveBeenCalledTimes(1);
      expect(input.send).toHaveBeenCalledWith({ type: "RETRY" });
    });

    it.each([
      ["checks.genuineFailed", "GENUINE_CHECK_REFUSED"],
      ["checks.genuineFailed", "GENUINE_CHECK_FAILED"],
      ["checks.genuineFailed", null],
      ["checks.checksIdle", "SECURE_CHANNEL_LOST"],
      ["checks.genuineCheck.running", null],
      ["deviceSetup.waiting", null],
      [null, null],
    ])("should not retry when continuing from %s with failure %s", (state, genuineFailureKind) => {
      const input = makeInput({ state, genuineFailureKind });
      const { result } = renderHook(() => useFunnelQuitCore(input));

      act(() => result.current.requestQuit());
      act(() => result.current.continueSetup());

      expect(result.current.quitConfirmationOpen).toBe(false);
      expect(input.send).not.toHaveBeenCalled();
    });
  });
});
