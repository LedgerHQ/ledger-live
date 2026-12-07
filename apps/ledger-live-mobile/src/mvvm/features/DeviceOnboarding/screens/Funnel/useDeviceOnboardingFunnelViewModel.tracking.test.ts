import {
  events,
  pages,
  clicks,
  screensOf,
  useSession,
  send,
  device,
  session,
  checksOf,
  setupOf,
  renderFunnel,
  seededMachineContext,
  seededSession,
  upToDate,
  declined,
  skipped,
  availableUpdate,
  offered,
  renderUpdateOffer,
  dropDuringPin,
  resetFunnelMocks,
  recorded,
} from "./funnelTestKit";
import { act } from "@tests/test-renderer";
import { type DeviceOnboardingContext } from "@features/platform-device-onboarding";
import { type DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";

describe("useDeviceOnboardingFunnelViewModel", () => {
  beforeEach(() => {
    resetFunnelMocks();
  });

  describe("when an unseeded device disconnects during the setup", () => {
    it("should keep the stage, reconnect to the same device and show the reconnecting sheet", () => {
      const { result, connect } = dropDuringPin();

      const setup = setupOf(result.current);
      expect(setup.stage.kind).toBe("pin");
      expect(setup.connection?.state).toBe("reconnecting");
      expect(connect).toHaveBeenCalledTimes(1);
      expect(connect).toHaveBeenCalledWith("device-id");
    });

    it("should show the failed sheet when the reconnection fails, and reconnect on retry", () => {
      const { result, connect, update } = dropDuringPin();

      update({ state: "awaitingSession", error: "unknown-error" });
      expect(setupOf(result.current).connection?.state).toBe("failed");

      act(() => setupOf(result.current).connection?.retry());

      expect(connect).toHaveBeenCalledTimes(2);
      expect(connect).toHaveBeenLastCalledWith("device-id");
    });

    it("should close the sheet on the same stage once the session is back", () => {
      const { result, update } = dropDuringPin();

      update({ state: "readingState" });

      const setup = setupOf(result.current);
      expect(setup.stage.kind).toBe("pin");
      expect(setup.connection).toBeNull();
    });

    it("should reconnect again on a second drop after reconnecting to a locked device", () => {
      const { result, connect, update } = dropDuringPin();

      update({ state: "deviceLocked" });
      const locked = setupOf(result.current);
      expect(locked.stage.kind).toBe("pin");
      expect(locked.connection).toBeNull();

      update({ state: "awaitingSession" });

      expect(setupOf(result.current).connection?.state).toBe("reconnecting");
      expect(connect).toHaveBeenCalledTimes(2);
    });

    it("should keep showing the connecting screen after a firmware update", () => {
      const { result } = dropDuringPin({ state: "awaitingSessionAfterFirmwareUpdate" });

      expect(result.current.status).toBe("connecting");
    });
  });

  describe("seeded funnel tracking", () => {
    it("should leave the refusal page and the retry click to the drawer when the device refuses", () => {
      useSession.mockReturnValue(
        seededSession(
          "checks.genuineFailed",
          {
            lastGenuineFailure: { kind: "GENUINE_CHECK_REFUSED" },
          } as Partial<DeviceOnboardingContext>,
          { genuineFailureKind: "GENUINE_CHECK_REFUSED" },
        ),
      );

      const { result } = renderFunnel();
      const checks = checksOf(result.current);
      checks.onRetry();

      expect(screensOf(checks)).toEqual([]);
      expect(checks.funnelProps).toMatchObject({ deviceType: "stax" });
      expect(clicks()).toEqual([]);
      expect(send).toHaveBeenCalledWith({ type: "RETRY" });
    });

    it.each([
      [null, ["Genuine Check success"]],
      ["offerSheet", ["Genuine Check success", "OS update required"]],
      ["decisionScreen", ["Genuine Check success", "OS update required refusal screen"]],
      ["unsupportedUsbDrawer", ["Genuine Check success", "Drawer : OS update unsupported"]],
    ] as const)("should show the genuine success page then the %s page", (step, expected) => {
      expect(screensOf(renderUpdateOffer(), step)).toEqual(expected);
    });

    it("should send the unsupported reason when the device needs USB", () => {
      const checks = renderUpdateOffer();

      expect(checks.screensFor?.("unsupportedUsbDrawer").at(-1)?.tracking).toEqual(
        expect.objectContaining({ reason: "usb_required", deviceType: "stax" }),
      );
    });

    it("should send the update availability on the genuine success page", () => {
      expect(renderUpdateOffer().screensFor?.("offerSheet")[0]?.tracking).toEqual(
        expect.objectContaining({
          category: "Genuine Check success",
          firmware_update_availability: "yes",
        }),
      );
    });

    it("should send close when the user closes the offer sheet", () => {
      renderUpdateOffer().onUpdateSheetClosed?.();

      expect(clicks()).toEqual(["close"]);
    });

    it.each([
      ["Install Ledger OS update", "onInstallUpdate"],
      ["Continue", "onUpdatePressed"],
      ["Skip Ledger OS update", "onDeclineUpdate"],
      ["close", "onClosePressed"],
    ] as const)("should send %s when the user presses it", (button, press) => {
      const checks = renderUpdateOffer();
      checks[press]?.();

      expect(clicks()).toEqual([button]);
    });

    it("should mark the firmware update as started on the Continue tap, before the eligibility check", () => {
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

      const { result } = renderFunnel();
      act(() => checksOf(result.current).onUpdatePressed?.());
      const exit = recorded.host?.onLeave?.("offerLedgerSync", seededMachineContext());

      expect(send).not.toHaveBeenCalled();
      expect(exit).toEqual(expect.objectContaining({ firmwareUpdateStarted: true }));
    });

    it("should leave from the checks without a click: the close button sends it", () => {
      useSession.mockReturnValue(seededSession("checks.firmwareCheck"));

      const { result } = renderFunnel();
      act(() => checksOf(result.current).onQuit?.());

      expect(clicks()).toEqual([]);
      expect(result.current.quitConfirmation?.isOpen).toBe(true);
      expect(events()).not.toContain("onboarding_aborted");
    });

    it("should send the genuine success page again, as a new screen, after a skipped OS update", () => {
      const before = renderUpdateOffer().screensFor?.("offerSheet")[0];
      useSession.mockReturnValue(
        seededSession(
          "checks.checksSucceeded",
          { firmware: declined },
          {
            firmwareUpToDate: false,
            firmwareChecked: true,
          },
        ),
      );

      const [after] = checksOf(renderFunnel().result.current).screensFor?.(null) ?? [];

      expect(after?.tracking).toEqual(
        expect.objectContaining({
          category: "Genuine Check success",
          firmware_update_availability: "yes",
        }),
      );
      expect(after?.key).not.toBe(before?.key);
    });

    it.each([
      [upToDate, "no"],
      [skipped, "unknown"],
    ] as const)("should send availability %o → %s on the result page", (check, availability) => {
      useSession.mockReturnValue(
        seededSession(
          "checks.checksSucceeded",
          { firmware: check },
          {
            firmwareUpToDate: check === upToDate,
            firmwareChecked: true,
          },
        ),
      );

      expect(checksOf(renderFunnel().result.current).screensFor?.(null)[0]?.tracking).toEqual(
        expect.objectContaining({ firmware_update_availability: availability }),
      );
    });

    it("should keep the checks page while the device is locked, so unlock sends it once", () => {
      useSession.mockReturnValue(seededSession("checks.firmwareCheck"));
      const { result, rerender } = renderFunnel();
      const before = checksOf(result.current).screensFor?.(null);

      useSession.mockReturnValue(seededSession("deviceLocked"));
      rerender(undefined);

      expect(checksOf(result.current).screensFor?.(null)).toEqual(before);
    });

    it.each([
      ["an unseeded device", "checks.checksSucceeded", { onboardedOnEntry: false }],
      ["a leave before the device read", null, null],
    ])("should send nothing for %s", (_case, state, context) => {
      useSession.mockReturnValue(
        session({
          status: state ? "running" : "connecting",
          state,
          liveDevice: state ? device : null,
          context: context as DeviceOnboardingSession["context"],
        }),
      );

      const { result } = renderFunnel();
      if (result.current.status === "connecting") result.current.onQuit();

      expect(pages()).toEqual([]);
      expect(events()).toEqual([]);
    });

    it("should send close from the connecting screen's close", () => {
      useSession.mockReturnValue({
        ...seededSession("checks.firmwareCheck"),
        status: "connecting",
        liveDevice: null,
      });

      const { result } = renderFunnel();
      if (result.current.status !== "connecting") throw new Error(result.current.status);
      act(() => {
        if (result.current.status === "connecting") result.current.onQuit();
      });

      expect(clicks()).toEqual(["close"]);
    });

    it.each([
      ["completed", true, ["onboarding_started", "onboarding_done"]],
      ["userQuit", true, ["onboarding_started", "onboarding_done"]],
      ["userQuit", false, ["onboarding_started", "onboarding_aborted"]],
      ["resumeFirmwareUpdate", true, ["onboarding_started", "onboarding_aborted"]],
      ["offerLedgerSync", true, ["onboarding_started"]],
      ["legacyFallback", true, ["onboarding_started", "onboarding_done"]],
      ["legacyFallback", false, ["onboarding_legacy_fallback"]],
    ] as const)("should end a %s exit (genuine: %s) with %j", (reason, genuine, sent) => {
      useSession.mockReturnValue(seededSession("readingState"));
      renderFunnel();

      const exit = recorded.host?.onLeave?.(
        reason,
        seededMachineContext({
          firmwareVersion: null,
          genuineVerdict: { sessionId: "s1", isGenuine: genuine },
        }),
      );

      expect(events()).toEqual(sent);
      const leftForLegacy = (sent as readonly string[]).includes("onboarding_legacy_fallback");
      expect(exit ?? null).toEqual(
        sent.length && !leftForLegacy ? expect.objectContaining({ deviceType: "stax" }) : null,
      );
    });
  });
});
