import React from "react";
import { act, renderHook } from "@testing-library/react";
import { I18nTestProvider } from "@shared/i18n/testing";
import type { DeviceOnboardingFlowHostRun } from "../../components/DeviceOnboardingFlowHost/types";
import { useFunnelQuit } from "./useFunnelQuit";

function Wrapper({ children }: { children: React.ReactNode }) {
  return <I18nTestProvider resources={{}}>{children}</I18nTestProvider>;
}

/** A finished run of an unseeded device still mid-setup, so quitting asks for confirmation. */
function finishedUnseededRun() {
  return {
    state: "done",
    context: { onboardedOnEntry: false },
    snapshot: undefined,
    send: jest.fn(),
  } as unknown as DeviceOnboardingFlowHostRun;
}

describe("useFunnelQuit", () => {
  it("closes through the fallback when a finished run has no dismiss handler", () => {
    const onFallbackClose = jest.fn();
    const run = finishedUnseededRun();
    const { result } = renderHook(
      () => useFunnelQuit({ run, applyExits: false, holdingLockedScreen: false, onFallbackClose }),
      { wrapper: Wrapper },
    );

    act(() => result.current.onQuit());
    expect(result.current.quitConfirmation).not.toBeNull();
    act(() => result.current.quitConfirmation?.onLeave());

    expect(onFallbackClose).toHaveBeenCalledTimes(1);
    expect(run.send).not.toHaveBeenCalled();
  });

  it("dismisses the funnel through its own handler when a finished run has one", () => {
    const onFallbackClose = jest.fn();
    const onDismissFunnel = jest.fn();
    const { result } = renderHook(
      () =>
        useFunnelQuit({
          run: finishedUnseededRun(),
          applyExits: false,
          holdingLockedScreen: false,
          onDismissFunnel,
          onFallbackClose,
        }),
      { wrapper: Wrapper },
    );

    act(() => result.current.onQuit());
    act(() => result.current.quitConfirmation?.onLeave());

    expect(onDismissFunnel).toHaveBeenCalledTimes(1);
    expect(onFallbackClose).not.toHaveBeenCalled();
  });

  it("exits to the app through its handler when a finished run applies exits", () => {
    const onFallbackClose = jest.fn();
    const onExitToApp = jest.fn();
    const onDismissFunnel = jest.fn();
    const run = finishedUnseededRun();
    const { result } = renderHook(
      () =>
        useFunnelQuit({
          run,
          applyExits: true,
          holdingLockedScreen: false,
          onExitToApp,
          onDismissFunnel,
          onFallbackClose,
        }),
      { wrapper: Wrapper },
    );

    act(() => result.current.onQuit());
    act(() => result.current.quitConfirmation?.onLeave());

    expect(onExitToApp).toHaveBeenCalledTimes(1);
    expect(onDismissFunnel).not.toHaveBeenCalled();
    expect(onFallbackClose).not.toHaveBeenCalled();
    expect(run.send).not.toHaveBeenCalled();
  });
});
