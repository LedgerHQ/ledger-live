import {
  events,
  resetNavigation,
  navigate,
  listeners,
  closeFirmwareHandover,
  firmwareUpdateHandover,
  useSession,
  send,
  device,
  doneWithSeed,
  session,
  setupOf,
  nanoX,
  recoverOf,
  restoreOf,
  successOf,
  recoverEnabled,
  renderRecoverFunnel,
  renderFunnelWithSyncOffer,
  syncOfferParams,
  renderFunnel,
  unseededContext,
  seededContext,
  upToDate,
  declined,
  skipped,
  offered,
  resetFunnelMocks,
} from "./funnelTestKit";
import { track } from "@shared/analytics";
import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useIsFocused } from "@react-navigation/native";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import { SeedPath, type FirmwareCheck } from "@features/platform-device-onboarding";
import { NavigatorName, ScreenName } from "~/const";
import { type DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";

describe("useDeviceOnboardingFunnelViewModel", () => {
  beforeEach(() => {
    resetFunnelMocks();
  });

  describe("onboarding_done of a new seed", () => {
    const doneEvents = () => events().filter(event => event === "onboarding_done");

    beforeEach(() => {
      useSession.mockReturnValue(
        session({
          state: "done",
          context: {
            onboardedOnEntry: false,
            checksPaused: false,
          } as DeviceOnboardingSession["context"],
          snapshot: {
            context: {
              onboardedOnEntry: false,
              deviceModelId: DmkDeviceModelId.STAX,
              offerSync: false,
              firmware: null,
              seedPath: SeedPath.NewSeed,
            },
          } as unknown as DeviceOnboardingSession["snapshot"],
        }),
      );
    });

    it("should send it when the user opens Recover, and not again on the success tap", () => {
      const { result, rerender } = renderRecoverFunnel();

      act(() => recoverOf(result.current).onOpenLiveApp());
      expect(doneEvents()).toHaveLength(1);
      expect(track).toHaveBeenCalledWith(
        "onboarding_done",
        expect.objectContaining({ seedConfiguration: "new_seed", ledger_sync_done: "no" }),
      );

      jest.mocked(useIsFocused).mockReturnValue(false);
      rerender(undefined);
      jest.mocked(useIsFocused).mockReturnValue(true);
      rerender(undefined);
      act(() => successOf(result.current).onFinish());

      expect(doneEvents()).toHaveLength(1);
    });

    it("should send it once on the success tap when the user skips Recover", () => {
      const { result } = renderRecoverFunnel();

      act(() => recoverOf(result.current).onSkip());
      expect(doneEvents()).toHaveLength(0);

      act(() => successOf(result.current).onFinish());

      expect(doneEvents()).toHaveLength(1);
    });
  });

  it("should show the success karaoke when an unseeded restore reaches done", () => {
    useSession.mockReturnValue(doneWithSeed("restorePhrase"));
    const { result, store } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(result.current.status).toBe("unseededSuccessKaraoke");
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
  });

  it("should not open Ledger Sync on a restore when the flag is off", () => {
    useSession.mockReturnValue(doneWithSeed("restorePhrase"));
    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    expect(result.current.status).toBe("unseededSuccessKaraoke");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("should offer Ledger Sync without the Recover pitch when protectServicesMobile is disabled", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result, store } = renderFunnelWithSyncOffer();

    expect(result.current.status).toBe("success");
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(ScreenName.DeviceOnboardingSyncOffer, syncOfferParams);

    act(() => successOf(result.current).onFinish());

    expect(store.getState().settings.hasBeenUpsoldProtect).toBe(false);
    expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
  });

  it("should offer Ledger Sync before the success karaoke of a restore", () => {
    useSession.mockReturnValue(doneWithSeed("restorePhrase"));
    const { result, store } = renderFunnelWithSyncOffer();

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(ScreenName.DeviceOnboardingSyncOffer, syncOfferParams);
    expect(result.current.status).toBe("unseededSuccessKaraoke");
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
    expect(resetNavigation).not.toHaveBeenCalled();
  });

  const recoverExits = ["onSkip", "onRemindLater"] as const;

  it.each(recoverExits)(
    "should offer Ledger Sync once after Recover %s when the device stays connected",
    exit => {
      useSession.mockReturnValue(doneWithSeed("newSeed"));
      const { result, store, rerender } = renderFunnelWithSyncOffer(recoverEnabled);

      expect(navigate).not.toHaveBeenCalled();
      act(() => recoverOf(result.current)[exit]());

      expect(navigate).toHaveBeenCalledWith(ScreenName.DeviceOnboardingSyncOffer, syncOfferParams);
      expect(result.current.status).toBe("success");
      expect(store.getState().settings.hasCompletedOnboarding).toBe(false);

      rerender(undefined);
      expect(navigate).toHaveBeenCalledTimes(1);
    },
  );

  it.each(recoverExits)(
    "should skip Ledger Sync after Recover %s when the device disconnects during Recover",
    exit => {
      const connected = doneWithSeed("newSeed");
      useSession.mockReturnValue(connected);
      const { result, rerender } = renderFunnelWithSyncOffer(recoverEnabled);
      expect(result.current.status).toBe("recoverNewSeed");

      useSession.mockReturnValue({ ...connected, device: null });
      rerender(undefined);
      act(() => recoverOf(result.current)[exit]());

      expect(result.current.status).toBe("success");
      expect(navigate).not.toHaveBeenCalled();

      useSession.mockReturnValue(connected);
      rerender(undefined);
      expect(navigate).not.toHaveBeenCalled();
    },
  );

  it("should complete a new seed on the success tap after Ledger Sync", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result, store } = renderFunnelWithSyncOffer(recoverEnabled);
    act(() => recoverOf(result.current).onSkip());
    act(() => successOf(result.current).onFinish());

    expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
    expect(store.getState().settings.hasBeenUpsoldProtect).toBe(true);
    expect(resetNavigation).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it("should open Ledger Sync once when the funnel regains focus", () => {
    useSession.mockReturnValue(doneWithSeed("restorePhrase"));
    const { rerender } = renderFunnelWithSyncOffer();

    jest.mocked(useIsFocused).mockReturnValue(false);
    rerender(undefined);
    jest.mocked(useIsFocused).mockReturnValue(true);
    rerender(undefined);

    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it("should not open Ledger Sync later when the device is gone at the success screen", () => {
    useSession.mockReturnValue({ ...doneWithSeed("restorePhrase"), liveDevice: null });
    const { result, rerender } = renderFunnelWithSyncOffer();

    expect(result.current.status).toBe("unseededSuccessKaraoke");
    expect(navigate).not.toHaveBeenCalled();

    useSession.mockReturnValue(doneWithSeed("restorePhrase"));
    rerender(undefined);

    expect(navigate).not.toHaveBeenCalled();
  });

  it("should leave a finished unseeded device without completing onboarding", () => {
    useSession.mockReturnValue(doneWithSeed("newSeed"));
    const { result, store } = renderHook(() => useDeviceOnboardingFunnelViewModel());

    act(() => result.current.quitConfirmation?.onLeave());

    expect(send).not.toHaveBeenCalled();
    expect(resetNavigation).toHaveBeenCalled();
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
  });

  it("should close a not genuine sheet with CLOSE on an unseeded device", () => {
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

    setupOf(result.current).checks?.onCloseSheet();

    expect(send).toHaveBeenCalledWith({ type: "CLOSE" });
  });

  it("should keep a seeded device on the checks screen", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareCheck",
        context: unseededContext({ onboardedOnEntry: true }),
      }),
    );

    const { result } = renderFunnel();

    expect(result.current.status).toBe("checks");
    expect(send).not.toHaveBeenCalled();
  });

  it("should show the setup screen while an unseeded device is checked", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareCheck",
        context: unseededContext(),
      }),
    );

    const { result } = renderFunnel();

    expect(setupOf(result.current).stage).toEqual({
      index: 0,
      total: 5,
      kind: "checks",
      indicator: "loading",
    });
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    ["the machine says the user left the update screen without updating", true],
    ["the machine has no such note", false],
  ])("should ask to confirm the skip as soon as %s: %s", (_, skipNeedsConfirmation) => {
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareUpdateOffered",
        context: unseededContext({ availableFirmwareVersion: "5.4.3", firmwareVersion: "2.1.0" }),
        snapshot: { context: { skipNeedsConfirmation } } as DeviceOnboardingSession["snapshot"],
      }),
    );

    const { result } = renderFunnel();

    expect(setupOf(result.current).checks?.confirmSkipUpdate).toBe(skipNeedsConfirmation);
  });

  it("should not ask to confirm the skip when the OS update is first offered", () => {
    useSession.mockReturnValue(
      session({ state: "checks.firmwareUpdateOffered", context: unseededContext() }),
    );

    const { result } = renderFunnel();

    expect(setupOf(result.current).checks?.confirmSkipUpdate).toBe(false);
  });

  it.each<[FirmwareCheck["kind"], boolean]>([
    ["declined", true],
    ["upToDate", false],
    ["skipped", false],
  ])("should report a firmware answer of %s as declined: %s", (kind, declined) => {
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareCheck",
        context: unseededContext(),
        snapshot: { context: { firmware: { kind } } } as DeviceOnboardingSession["snapshot"],
      }),
    );

    const { result } = renderFunnel();

    expect(setupOf(result.current).firmwareDeclined).toBe(declined);
  });

  it("should continue once each time an unseeded device reaches the end of the checks", () => {
    const unseeded = unseededContext();
    useSession.mockReturnValue(session({ state: "checks.checksSucceeded", context: unseeded }));

    const { result, rerender } = renderFunnel();

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: "CONTINUE" });
    expect(setupOf(result.current).stage.indicator).toBe("success");

    rerender(undefined);
    expect(send).toHaveBeenCalledTimes(1);

    useSession.mockReturnValue(session({ state: "deviceSetup.waiting", context: unseeded }));
    rerender(undefined);
    expect(setupOf(result.current).stage.indicator).toBe("success");

    useSession.mockReturnValue(session({ state: "checks.checksSucceeded", context: unseeded }));
    rerender(undefined);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("should continue again after a lock that happens once the checks have succeeded", () => {
    const unseeded = unseededContext();
    useSession.mockReturnValue(session({ state: "checks.checksSucceeded", context: unseeded }));
    const { result, rerender } = renderFunnel();

    expect(send).toHaveBeenCalledTimes(1);

    useSession.mockReturnValue(session({ state: "deviceLocked", context: unseeded }));
    rerender(undefined);
    expect(setupOf(result.current).suspendSheets).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);

    useSession.mockReturnValue(session({ state: "readingState", context: unseeded }));
    rerender(undefined);

    useSession.mockReturnValue(session({ state: "checks.checksSucceeded", context: unseeded }));
    rerender(undefined);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send).toHaveBeenLastCalledWith({ type: "CONTINUE" });
  });

  it("should count one fewer stage on a Nano, which asks the setup choice before the PIN", () => {
    useSession.mockReturnValue(
      session({
        state: "deviceSetup.pin",
        liveDevice: { ...device, modelId: DeviceModelId.nanoX },
        context: unseededContext({ currentOnboardingStep: "pin" }),
      }),
    );

    const { result } = renderFunnel();

    expect(setupOf(result.current).stage).toEqual({
      index: 2,
      total: 4,
      kind: "pin",
      indicator: "none",
    });
  });

  it("should show five stages on a Nano whose OS can only update after setup", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.genuineCheck.running",
        liveDevice: { ...device, modelId: DeviceModelId.nanoX },
        context: unseededContext(),
        snapshot: {
          context: {
            updateAfterSetup: false,
            isOnboarded: false,
            onboardedOnEntry: false,
            firmwareVersion: "2.4.0",
            deviceModelId: DmkDeviceModelId.NANO_X,
            lastDeviceState: null,
            recoveryKeyBackupOpen: false,
          },
        } as DeviceOnboardingSession["snapshot"],
      }),
    );

    const { result } = renderFunnel();

    expect(setupOf(result.current).stage).toEqual({
      index: 0,
      total: 5,
      kind: "genuine",
      indicator: "loading",
    });
  });

  it("should keep the setup stage while the device locks and unlocks during the safety warning", () => {
    const warning = unseededContext({ currentOnboardingStep: "safety-warning" });
    useSession.mockReturnValue(
      session({
        state: "deviceSetup.pin",
        context: unseededContext({ currentOnboardingStep: "pin" }),
      }),
    );

    const { result, rerender } = renderFunnel();

    for (const state of ["deviceLocked", "readingState", "deviceSetup.waiting"]) {
      useSession.mockReturnValue(session({ state, context: warning }));
      rerender(undefined);
      expect(setupOf(result.current).stage.kind).toBe("pin");
    }
  });

  it("should keep the PIN stage up during the safety warning", () => {
    const unseeded = unseededContext({ currentOnboardingStep: "pin" });
    useSession.mockReturnValue(session({ state: "deviceSetup.pin", context: unseeded }));

    const { result, rerender } = renderFunnel();

    useSession.mockReturnValue(
      session({
        state: "deviceSetup.pin",
        context: {
          ...unseeded,
          currentOnboardingStep: "safety-warning",
        } as DeviceOnboardingSession["context"],
      }),
    );
    rerender(undefined);

    expect(setupOf(result.current).stage.kind).toBe("pin");
  });

  it("should keep the checks stage throughout the reboot after an OS update", () => {
    const unseeded = unseededContext();
    useSession.mockReturnValue(
      session({ state: "checks.firmwareUpdateDelegated", context: unseeded }),
    );

    const { result, rerender } = renderFunnel();

    expect(setupOf(result.current).stage.kind).toBe("checks");

    const returning = unseededContext({ returningFromFirmwareUpdate: true });
    for (const state of ["awaitingSessionAfterFirmwareUpdate", "readingState", "routing"]) {
      useSession.mockReturnValue(session({ state, context: returning }));
      rerender(undefined);
      expect(setupOf(result.current).stage).toMatchObject({ kind: "checks", indicator: "loading" });
      expect(setupOf(result.current).connection).toBeNull();
    }
    useSession.mockReturnValue(session({ state: "checks.firmwareCheck", context: unseeded }));
    rerender(undefined);
    expect(setupOf(result.current).stage.kind).toBe("checks");

    useSession.mockReturnValue(session({ state: "checks.checksSucceeded", context: unseeded }));
    rerender(undefined);

    expect(setupOf(result.current).stage.indicator).toBe("success");
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: "CONTINUE" });
  });

  it("should open the OS update of an unseeded device as not onboarded", () => {
    const unseeded = unseededContext({
      isOnboarded: false,
      firmwareVersion: "1.0.0",
      availableFirmwareVersion: "1.1.0",
    });
    useSession.mockReturnValue(
      session({ state: "checks.firmwareUpdateOffered", context: unseeded }),
    );

    const { result, rerender } = renderFunnel();

    setupOf(result.current).checks?.onAcceptUpdate();
    expect(send).toHaveBeenCalledWith({ type: "USER_ACCEPT" });

    useSession.mockReturnValue(
      session({ state: "checks.firmwareUpdateDelegated", context: unseeded }),
    );
    rerender(undefined);

    expect(firmwareUpdateHandover).toHaveBeenLastCalledWith(
      expect.objectContaining({
        machineState: "checks.firmwareUpdateDelegated",
        isDeviceOnboarded: false,
      }),
    );
  });

  it.each([
    [true, true],
    [false, false],
  ])(
    "should flag a not genuine device when the verdict matches this session (%s)",
    (verdictMatchesSession, expected) => {
      useSession.mockReturnValue(
        session({
          state: "checks.checksIdle",
          context: unseededContext({
            checksPaused: true,
            genuineFailureKind: "DEVICE_NOT_GENUINE",
            verdictMatchesSession,
          }),
        }),
      );

      const { result } = renderFunnel();

      expect(setupOf(result.current).checks?.deviceNotGenuine).toBe(expected);
    },
  );

  it("should only close the quit sheet on Android back while the firmware handover opens", () => {
    useSession.mockReturnValue(
      session({ state: "checks.firmwareUpdateDelegated", context: unseededContext() }),
    );
    const { result } = renderFunnel();
    const preventDefault = jest.fn();

    act(() => setupOf(result.current).onQuit?.());
    expect(result.current.quitConfirmation?.isOpen).toBe(true);

    act(() => {
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });
    });

    expect(result.current.quitConfirmation?.isOpen).toBe(false);
    expect(closeFirmwareHandover).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("should close the firmware handover before quitting an unseeded update", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareUpdateDelegated",
        context: unseededContext(),
      }),
    );

    const { result } = renderFunnel();

    act(() => result.current.quitConfirmation?.onLeave());

    expect(closeFirmwareHandover).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: "QUIT" });
    expect(closeFirmwareHandover.mock.invocationCallOrder[0]).toBeLessThan(
      send.mock.invocationCallOrder[0],
    );
  });

  it("should send one QUIT when leave is pressed twice during an update", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareUpdateDelegated",
        context: unseededContext(),
      }),
    );

    const { result } = renderFunnel();

    act(() => {
      result.current.quitConfirmation?.onLeave();
      result.current.quitConfirmation?.onLeave();
    });

    expect(closeFirmwareHandover).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: "QUIT" });
  });

  it("should still show Recover restore when the deviceOnboarding flag hides the Recover pitch", () => {
    useSession.mockReturnValue(
      session({
        state: "deviceSetup.restoreRecover",
        context: unseededContext({ currentOnboardingStep: "restore-recover-backup" }),
      }),
    );

    const { result } = renderHook(() => useDeviceOnboardingFunnelViewModel(), {
      overrideInitialState: withFlagOverrides({
        deviceOnboarding: { enabled: true, params: { offerLedgerSync: false, recover: false } },
      }),
    });

    expect(result.current.status).toBe("recoverRestore");
    expect(send).not.toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
  });

  it("should show Recover restore while that step is on the device", () => {
    useSession.mockReturnValue(
      session({
        state: "deviceSetup.restoreRecover",
        context: unseededContext({ currentOnboardingStep: "restore-recover-backup" }),
      }),
    );

    const { result } = renderFunnel();

    expect(result.current.status).toBe("recoverRestore");
    expect(result.current.quitConfirmation?.isOpen).toBe(false);
    expect(send).not.toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
    expect(send).not.toHaveBeenCalledWith({ type: "RESUME_POLLING" });
  });

  it("should return to the restore choice on close and on Android back", () => {
    useSession.mockReturnValue(
      session({
        state: "deviceSetup.restoreRecover",
        context: unseededContext({ currentOnboardingStep: "restore-recover-backup" }),
      }),
    );
    const { result } = renderFunnel();
    const preventDefault = jest.fn();

    act(() => restoreOf(result.current).onClose());

    expect(result.current.status).toBe("setup");
    expect(setupOf(result.current).stage.infoCard).toBe("restoreChoice");
    expect(send).not.toHaveBeenCalledWith({ type: "QUIT" });

    useSession.mockReturnValue(
      session({
        state: "deviceSetup.restoreWords",
        context: unseededContext({ currentOnboardingStep: "restore-recovery-phrase" }),
      }),
    );
    const again = renderFunnel();
    useSession.mockReturnValue(
      session({
        state: "deviceSetup.restoreRecover",
        context: unseededContext({ currentOnboardingStep: "restore-recover-backup" }),
      }),
    );
    again.rerender(undefined);
    expect(again.result.current.status).toBe("recoverRestore");

    act(() => {
      listeners.get("beforeRemove")?.({ preventDefault, data: { action: { type: "GO_BACK" } } });
    });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(again.result.current.status).toBe("setup");
    expect(send).not.toHaveBeenCalledWith({ type: "QUIT" });
  });

  it("should open Recover only after polling has paused, then resume once", () => {
    navigate.mockClear();
    send.mockClear();
    jest.mocked(useIsFocused).mockReturnValue(true);
    useSession.mockReturnValue(
      session({
        state: "deviceSetup.restoreRecover",
        context: unseededContext({
          currentOnboardingStep: "restore-recover-backup",
          firmwareVersion: "1.8.0",
          pollingPaused: false,
        }),
      }),
    );

    const { result, rerender } = renderFunnel();

    act(() => restoreOf(result.current).onContinue());

    expect(send).toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
    expect(navigate).not.toHaveBeenCalled();

    useSession.mockReturnValue(
      session({
        state: "deviceSetup.restoreRecover",
        context: unseededContext({ pollingPaused: true, firmwareVersion: "1.8.0" }),
      }),
    );
    rerender(undefined);

    expect(navigate).toHaveBeenCalledWith(NavigatorName.Base, {
      screen: ScreenName.DeviceOnboardingRecover,
      params: {
        platform: "protect-simu",
        device,
        redirectTo: "restore",
      },
    });

    jest.mocked(useIsFocused).mockReturnValue(false);
    rerender(undefined);
    jest.mocked(useIsFocused).mockReturnValue(true);
    rerender(undefined);

    expect(send).toHaveBeenCalledWith({ type: "RESUME_POLLING" });
    expect(send.mock.calls.filter(([event]) => event.type === "RESUME_POLLING")).toHaveLength(1);

    jest.mocked(useIsFocused).mockReturnValue(false);
    rerender(undefined);
    jest.mocked(useIsFocused).mockReturnValue(true);
    rerender(undefined);

    expect(send.mock.calls.filter(([event]) => event.type === "RESUME_POLLING")).toHaveLength(1);
  });

  it("should resume instead of opening Recover when Close lands before the pause is acknowledged", () => {
    navigate.mockClear();
    send.mockClear();
    jest.mocked(useIsFocused).mockReturnValue(true);
    useSession.mockReturnValue(
      session({
        state: "deviceSetup.restoreRecover",
        context: unseededContext({
          currentOnboardingStep: "restore-recover-backup",
          firmwareVersion: "1.8.0",
          pollingPaused: false,
        }),
      }),
    );

    const { result, rerender } = renderFunnel();
    const restore = restoreOf(result.current);

    act(() => restore.onContinue());
    act(() => restore.onClose());

    expect(result.current.status).toBe("setup");

    useSession.mockReturnValue(
      session({
        state: "deviceSetup.restoreRecover",
        context: unseededContext({ pollingPaused: true, firmwareVersion: "1.8.0" }),
      }),
    );
    rerender(undefined);

    expect(navigate).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith({ type: "RESUME_POLLING" });
  });

  it("should not pause polling for a seeded device", () => {
    send.mockClear();
    useSession.mockReturnValue(
      session({
        state: "checks.firmwareCheck",
        context: seededContext(),
      }),
    );

    renderFunnel();

    expect(send).not.toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
    expect(send).not.toHaveBeenCalledWith({ type: "RESUME_POLLING" });
  });

  it("should restore the genuine check after reconnecting during the safety warning", () => {
    const unseeded = unseededContext({ currentOnboardingStep: "safety-warning" });
    useSession.mockReturnValue(session({ state: "awaitingSession", context: unseeded }));

    const { result, rerender } = renderFunnel();

    expect(result.current.status).toBe("failed");

    useSession.mockReturnValue(session({ state: "checks.firmwareCheck", context: unseeded }));
    rerender(undefined);

    expect(setupOf(result.current).stage).toEqual({
      index: 0,
      total: 5,
      kind: "checks",
      indicator: "loading",
    });

    useSession.mockReturnValue(session({ state: "deviceSetup.waiting", context: unseeded }));
    rerender(undefined);

    expect(setupOf(result.current).stage.kind).toBe("checks");
  });

  it("should offer retry when the device disconnects during the safety warning", () => {
    useSession.mockReturnValue(
      session({
        state: "awaitingSession",
        context: unseededContext({ currentOnboardingStep: "safety-warning" }),
      }),
    );

    const { result } = renderFunnel();

    expect(result.current.status).toBe("failed");
  });

  it("should let a cancelled genuine check be started again", () => {
    useSession.mockReturnValue(
      session({
        state: "checks.checksIdle",
        context: unseededContext({ checksPaused: true, firmwareUpToDate: false }),
      }),
    );

    const { result } = renderFunnel();

    expect(setupOf(result.current).checks?.state).toBe("idle");
    setupOf(result.current).checks?.onStart();
    expect(send).toHaveBeenCalledWith({ type: "RETRY" });
  });
});
