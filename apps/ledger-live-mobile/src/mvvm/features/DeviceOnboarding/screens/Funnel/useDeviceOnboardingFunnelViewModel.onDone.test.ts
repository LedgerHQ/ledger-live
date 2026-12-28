import {
  resetNavigation,
  navigate,
  listeners,
  useSession,
  send,
  device,
  doneWithSeed,
  session,
  checksOf,
  setupOf,
  recoverOf,
  successOf,
  recoverEnabled,
  renderRecoverFunnel,
  renderFunnel,
  unseededContext,
  upToDate,
  declined,
  skipped,
  resetFunnelMocks,
} from "./funnelTestKit";
import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useIsFocused } from "@react-navigation/native";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { SeedPath } from "@features/platform-device-onboarding";
import { NavigatorName } from "~/const";
import { i18n } from "~/context/Locale";
import { type DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";

describe("useDeviceOnboardingFunnelViewModel", () => {
  beforeEach(() => {
    resetFunnelMocks();
  });

  describe("on done", () => {
    function doneSession(onboardedOnEntry: boolean, seedPath: SeedPath | null) {
      return session({
        state: "done",
        status: "exited",
        context: { onboardedOnEntry, checksPaused: false } as DeviceOnboardingSession["context"],
        snapshot: { context: { seedPath } } as DeviceOnboardingSession["snapshot"],
      });
    }

    it.each([SeedPath.RestorePhrase, SeedPath.Recover, SeedPath.RecoveryKey, null])(
      "should end an unseeded restore (%s) on the success karaoke",
      seedPath => {
        useSession.mockReturnValue(doneSession(false, seedPath));

        const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

        expect(result.current.status).toBe("unseededSuccessKaraoke");
        expect(result.current.quitConfirmation).toBeNull();
      },
    );

    it("should leave a new seed to the Recover pitch", () => {
      useSession.mockReturnValue(doneSession(false, SeedPath.NewSeed));

      const { result } = renderRecoverFunnel();

      expect(result.current.status).toBe("recoverNewSeed");
    });

    it.each(["upToDate", "declined", "skipped"] as const)(
      "should leave a new seed to the Recover pitch once the held-back update is %s",
      kind => {
        useSession.mockReturnValue(
          session({
            state: "done",
            status: "exited",
            context: {
              onboardedOnEntry: false,
              isOnboarded: true,
              checksPaused: false,
            } as DeviceOnboardingSession["context"],
            snapshot: {
              context: {
                seedPath: SeedPath.NewSeed,
                updateAfterSetup: true,
                isOnboarded: true,
                firmware: { kind },
                sessionId: "session",
                genuineVerdict: { sessionId: "session", isGenuine: true },
              },
            } as DeviceOnboardingSession["snapshot"],
          }),
        );

        const { result } = renderRecoverFunnel();

        expect(result.current.status).toBe("recoverNewSeed");
      },
    );

    it("should keep a seeded device on the shipped success screen", () => {
      useSession.mockReturnValue(doneSession(true, SeedPath.RestorePhrase));

      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      expect(checksOf(result.current).state).toBe("succeeded");
    });
  });

  it.each([
    [true, true],
    [false, false],
    [undefined, false],
  ] as const)(
    "should tell the success screen the firmware is current only when the machine says so (%s)",
    (firmwareUpToDate, expected) => {
      useSession.mockReturnValue(
        session({
          state: "checks.checksSucceeded",
          context: { firmwareUpToDate, checksPaused: false } as DeviceOnboardingSession["context"],
        }),
      );

      const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

      expect(checksOf(result.current).firmwareUpToDate).toBe(expected);
    },
  );

  it("should leave the success screen when the user continues", () => {
    useSession.mockReturnValue(session({ state: "checks.checksSucceeded" }));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    checksOf(result.current).onContinue?.();

    expect(send).toHaveBeenCalledWith({ type: "CONTINUE" });
  });

  it("should withhold continue while the device is still leaving its check screen", () => {
    useSession.mockReturnValue(session({ state: "checks.leavingEarlyCheckScreen" }));

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const checks = checksOf(result.current);

    expect(checks.state).toBe("succeeded");
    expect(checks.onContinue).toBeUndefined();
  });

  it("should show the karaoke close when an unseeded device is waiting to start", () => {
    useSession.mockReturnValue(
      session({
        state: "awaitingStart",
        context: {
          onboardedOnEntry: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const screen = result.current;
    if (screen.status !== "unseededIntroKaraoke") throw new Error(screen.status);

    act(() => screen.unseededIntroKaraoke.onClose?.());

    expect(send).not.toHaveBeenCalled();
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
  });

  it("should send one CONTINUE when the karaoke finishes", () => {
    useSession.mockReturnValue(
      session({
        state: "awaitingStart",
        context: {
          onboardedOnEntry: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
        snapshot: {
          context: { seedPath: SeedPath.NewSeed },
        } as DeviceOnboardingSession["snapshot"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const screen = result.current;
    if (screen.status !== "unseededIntroKaraoke") throw new Error(screen.status);

    act(() => screen.unseededIntroKaraoke.onFinish());

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: "CONTINUE" });
  });

  it("should keep the intro under the unlock sheet when the device locks", () => {
    const unseededContext = {
      onboardedOnEntry: false,
      checksPaused: false,
    } as DeviceOnboardingSession["context"];
    useSession.mockReturnValue(session({ state: "awaitingStart", context: unseededContext }));
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    useSession.mockReturnValue(session({ state: "deviceLocked", context: unseededContext }));
    rerender(undefined);

    const locked = result.current;
    if (locked.status !== "unseededIntroKaraoke") throw new Error(locked.status);
    expect(locked.unseededIntroKaraoke.suspendSheets).toBe(true);
    expect(locked.unlockSheet).toEqual({
      deviceModelId: DeviceModelId.stax,
      deviceName: "Ledger Stax",
    });
    act(() => locked.unseededIntroKaraoke.onFinish());
    expect(send).not.toHaveBeenCalled();

    useSession.mockReturnValue(session({ state: "readingState", context: unseededContext }));
    rerender(undefined);

    expect(result.current.status).toBe("unseededIntroKaraoke");

    useSession.mockReturnValue(session({ state: "awaitingStart", context: unseededContext }));
    rerender(undefined);

    const unlocked = result.current;
    if (unlocked.status !== "unseededIntroKaraoke") throw new Error(unlocked.status);
    expect(unlocked.unlockSheet).toBeNull();
    act(() => unlocked.unseededIntroKaraoke.onFinish());
    expect(send).toHaveBeenCalledWith({ type: "CONTINUE" });
  });

  it("should suspend the intro sheets while the quit confirmation is open", () => {
    useSession.mockReturnValue(
      session({
        state: "awaitingStart",
        context: {
          onboardedOnEntry: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const screen = result.current;
    if (screen.status !== "unseededIntroKaraoke") throw new Error(screen.status);
    expect(screen.unseededIntroKaraoke.suspendSheets).toBe(false);

    act(() => screen.unseededIntroKaraoke.onClose?.());

    const confirming = result.current;
    if (confirming.status !== "unseededIntroKaraoke") throw new Error(confirming.status);
    expect(confirming.quitConfirmation?.isOpen).toBe(true);
    expect(confirming.unseededIntroKaraoke.suspendSheets).toBe(true);
    expect(send).not.toHaveBeenCalled();
  });

  it("should keep one quit sheet when the setup screen takes over from the karaoke", () => {
    useSession.mockReturnValue(
      session({
        state: "awaitingStart",
        context: unseededContext(),
      }),
    );
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const screen = result.current;
    if (screen.status !== "unseededIntroKaraoke") throw new Error(screen.status);

    act(() => screen.unseededIntroKaraoke.onClose?.());
    expect(result.current.quitConfirmation?.isOpen).toBe(true);

    useSession.mockReturnValue(
      session({ state: "checks.firmwareCheck", context: unseededContext() }),
    );
    rerender(undefined);
    expect(result.current.status).toBe("setup");
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
    expect(setupOf(result.current).suspendSheets).toBe(true);

    act(() => result.current.quitConfirmation?.onContinue());
    expect(result.current.quitConfirmation?.isOpen).toBe(false);

    useSession.mockReturnValue(session({ state: "awaitingStart", context: unseededContext() }));
    rerender(undefined);
    expect(result.current.status).toBe("unseededIntroKaraoke");
    expect(result.current.quitConfirmation?.isOpen).toBe(false);
  });

  it("should keep the checks screen when a seeded device is waiting to start", () => {
    useSession.mockReturnValue(
      session({
        state: "awaitingStart",
        context: {
          onboardedOnEntry: true,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(checksOf(result.current).state).toBe("idle");
    expect(result.current.quitConfirmation?.isOpen).toBe(false);
  });

  it("should ask before the header close leaves a seeded device's checks", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareCheck",
        context: {
          onboardedOnEntry: true,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    act(() => checksOf(result.current).onQuit?.());

    expect(send).not.toHaveBeenCalled();
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
  });

  it("should ask before Android back leaves a seeded device's checks", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareCheck",
        context: {
          onboardedOnEntry: true,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    act(() => {
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });
    });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
  });

  it("should leave a finished restore for the portfolio on Android back, without completing it", () => {
    useSession.mockReturnValue(
      session({
        state: "done",
        status: "running",
        context: {
          onboardedOnEntry: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
        snapshot: {
          context: { seedPath: SeedPath.RestorePhrase },
        } as DeviceOnboardingSession["snapshot"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    act(() => {
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });
    });

    expect(result.current.status).toBe("unseededSuccessKaraoke");
    expect(send).not.toHaveBeenCalled();
    expect(resetNavigation).toHaveBeenCalledWith(
      expect.objectContaining({ routes: [expect.objectContaining({ name: NavigatorName.Base })] }),
    );
  });

  it("should ask before Android back leaves a new seed's done screen", () => {
    useSession.mockReturnValue(
      session({
        state: "done",
        status: "running",
        context: {
          onboardedOnEntry: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
        snapshot: {
          context: { seedPath: SeedPath.NewSeed },
        } as DeviceOnboardingSession["snapshot"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    act(() => {
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });
    });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
    expect(send).not.toHaveBeenCalled();
    expect(resetNavigation).not.toHaveBeenCalled();
  });

  it("should release the error sheet while Android back asks to leave a seeded device", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.genuineFailed",
        context: {
          onboardedOnEntry: true,
          genuineFailureKind: "GENUINE_CHECK_REFUSED",
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();
    expect(checksOf(result.current).suspendSheets).toBeFalsy();

    act(() => {
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });
    });

    expect(result.current.quitConfirmation?.isOpen).toBe(true);
    expect(checksOf(result.current).suspendSheets).toBe(true);
    expect(send).not.toHaveBeenCalled();

    act(() => result.current.quitConfirmation?.onContinue());

    expect(result.current.quitConfirmation?.isOpen).toBe(false);
    expect(checksOf(result.current).suspendSheets).toBeFalsy();
    expect(send).not.toHaveBeenCalled();
  });

  it("should ask before leaving when an unseeded device closes the genuine check stage", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.notGenuineSupport",
        context: {
          onboardedOnEntry: false,
          genuineFailureKind: "DEVICE_NOT_GENUINE",
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    act(() => setupOf(result.current).onQuit?.());

    expect(send).not.toHaveBeenCalled();
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
    expect(setupOf(result.current).suspendSheets).toBe(true);
  });

  it("should leave without asking once a seeded device's genuine check has a verdict", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.notGenuineSupport",
        context: {
          onboardedOnEntry: true,
          isGenuine: false,
          verdictMatchesSession: true,
          genuineFailureKind: "DEVICE_NOT_GENUINE",
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(result.current.quitConfirmation).toBeNull();

    act(() => checksOf(result.current).onQuit?.());

    expect(send).toHaveBeenCalledWith({ type: "QUIT" });
  });

  it("should still ask when a seeded device's verdict belongs to an older session", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareCheck",
        context: {
          onboardedOnEntry: true,
          isGenuine: true,
          verdictMatchesSession: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    act(() => checksOf(result.current).onQuit?.());

    expect(send).not.toHaveBeenCalled();
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
  });

  it("should name the genuine and OS check when a seeded device asks before leaving", () => {
    useSession.mockReturnValue(
      session({
        state: "awaitingStart",
        context: {
          onboardedOnEntry: true,
          currentSetupStep: null,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(result.current.quitConfirmation?.stepName).toBe(
      i18n.t("deviceOnboarding.quitConfirmation.steps.checks"),
    );
  });

  it("should drop an open confirmation when a seeded device's genuine check completes", () => {
    const context = { onboardedOnEntry: true, verdictMatchesSession: null, checksPaused: false };
    useSession.mockReturnValue(
      session({
        state: "checks.genuineCheck",
        context: context as DeviceOnboardingSession["context"],
      }),
    );
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    act(() => checksOf(result.current).onQuit?.());
    expect(result.current.quitConfirmation?.isOpen).toBe(true);

    useSession.mockReturnValue(
      session({
        state: "checks.firmwareCheck",
        context: {
          ...context,
          isGenuine: true,
          verdictMatchesSession: true,
        } as DeviceOnboardingSession["context"],
      }),
    );
    rerender(undefined);

    expect(result.current.quitConfirmation).toBeNull();
    expect(checksOf(result.current).suspendSheets).toBeFalsy();
  });

  it("should send one QUIT when a seeded device confirms leaving", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareCheck",
        context: {
          onboardedOnEntry: true,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    act(() => checksOf(result.current).onQuit?.());
    act(() => {
      result.current.quitConfirmation?.onLeave();
      result.current.quitConfirmation?.onLeave();
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: "QUIT" });
  });

  it("should open the quit sheet on Android back and close it on the next back", () => {
    useSession.mockReturnValue(
      session({
        state: "deviceSetup.pin",
        context: unseededContext({ currentOnboardingStep: "pin" }),
      }),
    );
    const { result } = renderFunnel();
    const preventDefault = jest.fn();
    const back = () =>
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });

    act(() => back());

    expect(result.current.status).toBe("setup");
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
    expect(setupOf(result.current).suspendSheets).toBe(true);

    act(() => back());

    expect(preventDefault).toHaveBeenCalledTimes(2);
    expect(send).not.toHaveBeenCalled();
    expect(result.current.quitConfirmation?.isOpen).toBe(false);
  });

  it("should show the unlock sheet over setup while an unseeded device is locked", () => {
    const context = unseededContext();
    useSession.mockReturnValue(session({ state: "checks.firmwareCheck", context }));
    const { result, rerender } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const preventDefault = jest.fn();

    act(() => {
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });
    });
    expect(result.current.status).toBe("setup");
    expect(result.current.quitConfirmation?.isOpen).toBe(true);

    useSession.mockReturnValue(session({ state: "deviceLocked", context }));
    rerender(undefined);

    const locked = result.current;
    if (locked.status !== "setup") throw new Error(locked.status);
    expect(locked.unlockSheet).toEqual({
      deviceModelId: DeviceModelId.stax,
      deviceName: "Ledger Stax",
    });
    expect(locked.quitConfirmation?.isOpen).toBe(false);
    expect(setupOf(locked).suspendSheets).toBe(true);
    expect(send).not.toHaveBeenCalled();

    useSession.mockReturnValue(session({ state: "readingState", context }));
    rerender(undefined);
    if (result.current.status !== "setup") throw new Error(result.current.status);
    expect(result.current.unlockSheet).toBeNull();
    expect(setupOf(result.current).suspendSheets).toBe(true);

    useSession.mockReturnValue(session({ state: "checks.firmwareCheck", context }));
    rerender(undefined);
    expect(result.current.status).toBe("setup");
    expect(result.current.quitConfirmation?.isOpen).toBe(true);
    expect(setupOf(result.current).suspendSheets).toBe(true);
  });

  it("should show the setup screen while an unseeded device waits for approval", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.genuineCheck.awaitingApproval",
        context: {
          onboardedOnEntry: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(result.current.status).toBe("setup");
    expect(send).not.toHaveBeenCalled();
  });

  it("should close the confirmation without sending anything", () => {
    useSession.mockReturnValue(
      session({
        state: "awaitingStart",
        context: {
          onboardedOnEntry: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const screen = result.current;
    if (screen.status !== "unseededIntroKaraoke") throw new Error(screen.status);

    act(() => screen.unseededIntroKaraoke.onClose?.());
    act(() => result.current.quitConfirmation?.onContinue());

    expect(send).not.toHaveBeenCalled();
    expect(result.current.quitConfirmation?.isOpen).toBe(false);
  });

  it("should send one QUIT when an unseeded device leaves without saving", () => {
    useSession.mockReturnValue(
      session({
        state: "awaitingStart",
        context: {
          onboardedOnEntry: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
      }),
    );
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());
    const screen = result.current;
    if (screen.status !== "unseededIntroKaraoke") throw new Error(screen.status);

    act(() => screen.unseededIntroKaraoke.onClose?.());
    act(() => {
      result.current.quitConfirmation?.onLeave();
      result.current.quitConfirmation?.onLeave();
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: "QUIT" });
  });

  it("should keep Recover when a new seed reaches done", () => {
    useSession.mockReturnValue(
      session({
        state: "done",
        context: {
          onboardedOnEntry: false,
          checksPaused: false,
        } as DeviceOnboardingSession["context"],
        snapshot: {
          context: { seedPath: SeedPath.NewSeed },
        } as DeviceOnboardingSession["snapshot"],
      }),
    );

    const { result } = renderRecoverFunnel();

    expect(result.current.status).toBe("recoverNewSeed");
  });

  it("should show Recover when an unseeded device reaches done on a new seed", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));

    const { result } = renderRecoverFunnel();

    expect(result.current.status).toBe("recoverNewSeed");
  });

  it("should skip the Recover pitch when protectServicesMobile is disabled", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result, store } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(result.current.status).toBe("success");
    expect(navigate).not.toHaveBeenCalled();

    act(() => successOf(result.current).onFinish());

    expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
    expect(store.getState().settings.hasBeenUpsoldProtect).toBe(false);
    expect(store.getState().postOnboarding.actionsToComplete).not.toContain("recover");
  });

  it("should skip the Recover pitch when the deviceOnboarding flag hides Recover", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel(), {
      overrideInitialState: withFlagOverrides({
        ...recoverEnabled,
        deviceOnboarding: { enabled: true, params: { offerLedgerSync: false, recover: false } },
      }),
    });

    expect(result.current.status).toBe("success");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("should show the Recover pitch when a saved deviceOnboarding value predates the recover param", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel(), {
      overrideInitialState: withFlagOverrides({
        ...recoverEnabled,
        deviceOnboarding: { enabled: true, params: { offerLedgerSync: false } },
      }),
    });

    expect(result.current.status).toBe("recoverNewSeed");
  });

  it("should move to the success karaoke when Recover is skipped", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result } = renderRecoverFunnel();
    act(() => recoverOf(result.current).onSkip());

    expect(result.current.status).toBe("success");
  });

  it("should add the recover action and show success when the user asks to be reminded", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result, store } = renderRecoverFunnel();
    act(() => recoverOf(result.current).onRemindLater());

    expect(result.current.status).toBe("success");
    expect(store.getState().postOnboarding.actionsToComplete).toContain("recover");
  });

  it("should open Recover without completing onboarding", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result, store } = renderRecoverFunnel();
    act(() => recoverOf(result.current).onOpenLiveApp());

    expect(navigate).toHaveBeenCalledWith("Base", {
      screen: "DeviceOnboardingRecover",
      params: { platform: "protect-simu", device },
    });
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
    expect(result.current.status).toBe("recoverNewSeed");
  });

  it("should show the success karaoke when the funnel is focused again after Recover", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result, rerender } = renderRecoverFunnel();
    act(() => recoverOf(result.current).onOpenLiveApp());
    jest.mocked(useIsFocused).mockReturnValue(false);
    rerender(undefined);
    expect(result.current.status).toBe("recoverNewSeed");

    jest.mocked(useIsFocused).mockReturnValue(true);
    rerender(undefined);
    expect(result.current.status).toBe("success");
  });

  it("should complete onboarding on the success tap after the pitch", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result, store } = renderRecoverFunnel();
    act(() => recoverOf(result.current).onSkip());
    act(() => successOf(result.current).onFinish());

    expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
    expect(store.getState().settings.hasBeenUpsoldProtect).toBe(true);
    expect(resetNavigation).toHaveBeenCalled();
  });
});
