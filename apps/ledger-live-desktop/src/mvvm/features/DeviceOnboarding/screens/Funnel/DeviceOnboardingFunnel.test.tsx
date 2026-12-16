import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { act, fireEvent, render, screen, withFlagOverrides, within } from "tests/testSetup";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import {
  OnboardingStep,
  SeedPath,
  type DeviceOnboardingSessionDevice,
} from "@features/platform-device-onboarding";
import { reconnectTimeoutMs } from "@features/flow-device-onboarding";
import { recoverNewSeedTestIds, syncOfferTestIds } from "@features/flow-device-onboarding/testing";
import type { DeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import type { FirmwareUpdateWithAppsRestore } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateWithAppsRestore";
import { DeviceOnboardingFunnel } from "./DeviceOnboardingFunnel";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";

const mockNavigate = jest.fn();
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

const nanoX = {
  deviceId: "nano-x-id",
  deviceName: "Nano X 1A2B",
  modelId: "nanoX",
  wired: true,
};

const nanoSession: DeviceOnboardingSessionDevice = {
  name: "My Nano",
  modelId: "nanoX",
  sessionId: "session-1",
  wired: true,
};

type FakeRun = DeviceOnboardingQaFunnelProps["run"];

function fakeRun(overrides: Partial<FakeRun> = {}): FakeRun {
  return {
    state: "readingState",
    context: null,
    snapshot: undefined,
    device: null,
    liveDevice: nanoX,
    status: "running",
    error: null,
    send: jest.fn(),
    connect: jest.fn(),
    abortFirmwareReconnect: jest.fn(),
    ...overrides,
  } as FakeRun;
}

function funnelProps(run: FakeRun, overrides: Partial<DeviceOnboardingQaFunnelProps> = {}) {
  return {
    wasReadOnlyAtEntry: true,
    applyExits: false,
    status: run.status,
    error: run.error,
    canContinue: false,
    run,
    onContinue: jest.fn(),
    onRetry: jest.fn(),
    onClose: jest.fn(),
    ...overrides,
  } satisfies DeviceOnboardingQaFunnelProps;
}

function renderFunnel(run: FakeRun, overrides: Partial<DeviceOnboardingQaFunnelProps> = {}) {
  const props = funnelProps(run, overrides);
  const view = render(<DeviceOnboardingFunnel {...props} />);
  const rerenderWith = (next: FakeRun) =>
    view.rerender(
      <DeviceOnboardingFunnel {...props} run={next} status={next.status} error={next.error} />,
    );
  return { props, rerenderWith };
}

describe("DeviceOnboardingFunnel", () => {
  beforeEach(() => {
    jest.mocked(openURL).mockClear();
    mockNavigate.mockClear();
  });

  describe("locked device", () => {
    it("should ask to unlock the device over the current screen", () => {
      renderFunnel(fakeRun({ state: "deviceLocked" }));

      expect(screen.getByTestId("device-onboarding-unlock-sheet")).toBeVisible();
      expect(screen.getByLabelText("Unlock your Ledger Nano X")).toBeVisible();
    });

    it("should not offer to close the unlock sheet", () => {
      renderFunnel(fakeRun({ state: "deviceLocked" }));

      expect(screen.queryByRole("button", { name: /close/i })).toBeNull();
    });

    it("should hide the unlock sheet once the device is unlocked", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: "deviceLocked" }));

      rerenderWith(fakeRun({ state: "readingState" }));

      expect(screen.queryByTestId("device-onboarding-unlock-sheet")).toBeNull();
    });
  });

  describe("device dropped during the checks", () => {
    it("should ask to power the device on while the session reconnects", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: "checks.checksIdle" }));

      rerenderWith(fakeRun({ state: "awaitingSession", error: null }));

      expect(screen.getByTestId("device-onboarding-power-on-sheet")).toBeVisible();
      expect(screen.getByLabelText("Power on and unlock your Ledger Nano X")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-reconnect-failed-sheet")).toBeNull();
    });

    it("should quit from the power-on sheet header, and not on Escape", () => {
      const run = fakeRun({ state: "checks.checksIdle" });
      const { rerenderWith } = renderFunnel(run);
      rerenderWith(fakeRun({ state: "awaitingSession", send: run.send }));

      fireEvent.keyDown(screen.getByTestId("device-onboarding-power-on-sheet"), { key: "Escape" });
      expect(run.send).not.toHaveBeenCalled();

      const powerOnSheet = screen.getByTestId("device-onboarding-power-on-sheet");
      fireEvent.click(within(powerOnSheet).getByRole("button", { name: /close/i }));
      expect(run.send).toHaveBeenCalledWith({ type: "QUIT" });
    });

    it("should hold the checks screen across transient machine states without flashing Connecting (US-04)", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: "checks.checksIdle" }));
      expect(screen.getByTestId("device-onboarding-checks")).toBeVisible();

      rerenderWith(fakeRun({ state: "readingState" }));
      expect(screen.getByTestId("device-onboarding-checks")).toBeVisible();

      rerenderWith(fakeRun({ state: "quitting" }));
      expect(screen.getByTestId("device-onboarding-checks")).toBeVisible();
    });

    it("should reconnect the device that dropped by its id", () => {
      const run = fakeRun({ state: "checks.checksIdle" });
      const { rerenderWith } = renderFunnel(run);

      rerenderWith(fakeRun({ state: "awaitingSession", connect: run.connect }));

      expect(run.connect).toHaveBeenCalledWith("nano-x-id");
    });

    it("should show the failed sheet with Try again and Get help when the connection errors", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: "checks.checksIdle" }));

      rerenderWith(fakeRun({ state: "awaitingSession", error: "unknown-error" }));

      expect(screen.getByTestId("device-onboarding-reconnect-failed-sheet")).toBeVisible();
      expect(screen.getByText("Couldn't connect to Ledger Nano X")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-power-on-sheet")).toBeNull();
    });

    it("should try the same device again from the failed sheet", () => {
      const run = fakeRun({ state: "checks.checksIdle" });
      const { rerenderWith } = renderFunnel(run);
      rerenderWith(
        fakeRun({ state: "awaitingSession", error: "unknown-error", connect: run.connect }),
      );
      (run.connect as jest.Mock).mockClear();

      fireEvent.click(screen.getByRole("button", { name: "Try again" }));

      expect(run.connect).toHaveBeenCalledWith("nano-x-id");
    });

    it("should open the help article from the failed sheet with Get help, and keep the funnel", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: "checks.checksIdle" }));
      rerenderWith(fakeRun({ state: "awaitingSession", error: "unknown-error" }));

      fireEvent.click(screen.getByRole("button", { name: "Get help" }));

      expect(openURL).toHaveBeenCalledWith(urls.troubleshootingUSB);
      expect(screen.getByTestId("device-onboarding-reconnect-failed-sheet")).toBeVisible();
    });

    it("should show the failed sheet once the device stays off for the whole reconnection window", () => {
      jest.useFakeTimers();
      try {
        const { rerenderWith } = renderFunnel(fakeRun({ state: "checks.checksIdle" }));
        rerenderWith(fakeRun({ state: "awaitingSession" }));
        expect(screen.getByTestId("device-onboarding-power-on-sheet")).toBeVisible();

        act(() => {
          jest.advanceTimersByTime(reconnectTimeoutMs);
        });

        expect(screen.getByTestId("device-onboarding-reconnect-failed-sheet")).toBeVisible();
      } finally {
        jest.useRealTimers();
      }
    });

    it("should close the funnel from the post-update power-on sheet when the run cannot abort the reconnect", () => {
      const run = fakeRun({
        state: "awaitingSessionAfterFirmwareUpdate",
        abortFirmwareReconnect: undefined,
      });
      const { props } = renderFunnel(run);

      const powerOnSheet = screen.getByTestId("device-onboarding-power-on-sheet");
      fireEvent.click(within(powerOnSheet).getByRole("button", { name: /close/i }));

      expect(props.onClose).toHaveBeenCalled();
      expect(run.send).not.toHaveBeenCalled();
    });

    it("should show the power-on sheet and then the failed sheet while waiting for an updated device", () => {
      jest.useFakeTimers();
      try {
        const run = fakeRun({ state: "awaitingSessionAfterFirmwareUpdate" });
        renderFunnel(run);

        expect(screen.getByTestId("device-onboarding-power-on-sheet")).toBeVisible();

        act(() => {
          jest.advanceTimersByTime(reconnectTimeoutMs);
        });

        expect(screen.getByTestId("device-onboarding-reconnect-failed-sheet")).toBeVisible();
        fireEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(run.connect).toHaveBeenCalledWith();
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe("unseeded quit confirmation", () => {
    const unseededContext = (overrides: Record<string, unknown> = {}) =>
      ({
        onboardedOnEntry: false,
        currentSetupStep: null,
        ...overrides,
      }) as unknown as FakeRun["context"];

    it.each([
      ["readingState", null, "Introduction"],
      ["checks.checksIdle", null, "Genuine & OS check"],
      ["setup.inProgress", OnboardingStep.ChooseName, "Device name"],
      ["setup.inProgress", OnboardingStep.Pin, "PIN"],
      ["setup.inProgress", OnboardingStep.SetupChoice, "Setup choice"],
      ["setup.inProgress", OnboardingStep.NewDevice, "Security setup"],
      ["setup.inProgress", OnboardingStep.RestoreSeed, "Restore access"],
    ])("opens S12 with step '%s' / '%s' -> '%s'", (state, currentSetupStep, expectedStep) => {
      renderFunnel(
        fakeRun({
          state,
          context: unseededContext({ currentSetupStep }),
        }),
      );

      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      const dialog = screen.getByTestId("device-onboarding-quit-confirmation");
      expect(dialog).toBeVisible();
      expect(within(dialog).getByText("Pause setup now?")).toBeVisible();
      expect(
        within(dialog).getByText(
          new RegExp(`You'll need to restart from ${expectedStep} next time\\.`),
        ),
      ).toBeVisible();
    });

    it("closes S12 on Continue setup without sending QUIT", () => {
      const run = fakeRun({
        state: "setup.inProgress",
        context: unseededContext({ currentSetupStep: "PIN" }),
      });
      renderFunnel(run);

      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(screen.getByTestId("device-onboarding-quit-confirmation")).toBeVisible();

      fireEvent.click(screen.getByTestId("device-onboarding-quit-confirmation-continue"));
      expect(screen.queryByTestId("device-onboarding-quit-confirmation")).toBeNull();
      expect(run.send).not.toHaveBeenCalled();
    });

    it("sends QUIT once on Leave without saving, even on double click", () => {
      const run = fakeRun({
        state: "setup.inProgress",
        context: unseededContext({ currentSetupStep: "PIN" }),
      });
      renderFunnel(run);

      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      const leaveButton = screen.getByTestId("device-onboarding-quit-confirmation-leave");
      fireEvent.click(leaveButton);
      fireEvent.click(leaveButton);

      expect(run.send).toHaveBeenCalledTimes(1);
      expect(run.send).toHaveBeenCalledWith({ type: "QUIT" });
    });

    it("navigates to / without sending QUIT when state is done and applyExits is on", () => {
      const run = fakeRun({
        state: "done",
        context: unseededContext(),
      });
      renderFunnel(run, { applyExits: true });

      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      fireEvent.click(screen.getByTestId("device-onboarding-quit-confirmation-leave"));

      expect(run.send).not.toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });

    it("dismisses the QA funnel without navigating when state is done and applyExits is off", () => {
      const onDismissFunnel = jest.fn();
      const run = fakeRun({
        state: "done",
        context: unseededContext(),
      });
      renderFunnel(run, { applyExits: false, onDismissFunnel });

      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      fireEvent.click(screen.getByTestId("device-onboarding-quit-confirmation-leave"));

      expect(run.send).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(onDismissFunnel).toHaveBeenCalledTimes(1);
    });

    it("hides S12 while the unlock dialog is on top and shows it once unlocked", () => {
      const run = fakeRun({
        state: "setup.inProgress",
        context: unseededContext({ currentSetupStep: "PIN" }),
      });
      const { rerenderWith } = renderFunnel(run);

      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(screen.getByTestId("device-onboarding-quit-confirmation")).toBeVisible();

      rerenderWith({ ...run, state: "deviceLocked" });
      expect(screen.getByTestId("device-onboarding-unlock-sheet")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-quit-confirmation")).toBeNull();

      rerenderWith({ ...run, state: "setup.inProgress" });
      expect(screen.getByTestId("device-onboarding-quit-confirmation")).toBeVisible();
    });

    it("aborts firmware reconnect without confirmation during awaitingSessionAfterFirmwareUpdate", () => {
      const run = fakeRun({
        state: "awaitingSessionAfterFirmwareUpdate",
        context: unseededContext(),
      });
      renderFunnel(run);

      const powerOnSheet = screen.getByTestId("device-onboarding-power-on-sheet");
      fireEvent.click(within(powerOnSheet).getByRole("button", { name: /close/i }));

      expect(screen.queryByTestId("device-onboarding-quit-confirmation")).toBeNull();
      expect(run.abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    });

    it("keeps the checks step on an open S12 when the device drops", () => {
      const run = fakeRun({ state: "checks.checksIdle", context: unseededContext() });
      const { rerenderWith } = renderFunnel(run);

      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      rerenderWith(fakeRun({ state: "awaitingSession", context: unseededContext() }));

      const dialog = screen.getByTestId("device-onboarding-quit-confirmation");
      expect(
        within(dialog).getByText(/You'll need to restart from Genuine & OS check next time\./),
      ).toBeVisible();
    });

    it("names the checks step when S12 opens after the device dropped", () => {
      const run = fakeRun({ state: "checks.checksIdle", context: unseededContext() });
      const { rerenderWith } = renderFunnel(run);
      rerenderWith(fakeRun({ state: "awaitingSession", context: unseededContext() }));

      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      const dialog = screen.getByTestId("device-onboarding-quit-confirmation");
      expect(
        within(dialog).getByText(/You'll need to restart from Genuine & OS check next time\./),
      ).toBeVisible();
    });
  });

  describe("seeded device quit", () => {
    it("sends QUIT from the close button, then returns to QA from the done machine", () => {
      const seededContext = {
        onboardedOnEntry: true,
        currentSetupStep: "PIN",
      } as unknown as FakeRun["context"];
      const onDismissFunnel = jest.fn();
      const run = fakeRun({ state: "setup.inProgress", context: seededContext });
      const { rerenderWith } = renderFunnel(run, { applyExits: false, onDismissFunnel });

      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      fireEvent.click(screen.getByTestId("device-onboarding-quit-confirmation-leave"));

      expect(run.send).toHaveBeenCalledTimes(1);
      expect(run.send).toHaveBeenCalledWith({ type: "QUIT" });
      expect(onDismissFunnel).not.toHaveBeenCalled();

      rerenderWith(fakeRun({ state: "done", context: seededContext, send: run.send }));
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      fireEvent.click(screen.getByTestId("device-onboarding-quit-confirmation-leave"));

      expect(run.send).toHaveBeenCalledTimes(1);
      expect(onDismissFunnel).toHaveBeenCalledTimes(1);
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe("os update and apps restore", () => {
    function updateFlow(
      overrides: Partial<FirmwareUpdateWithAppsRestore> = {},
    ): FirmwareUpdateWithAppsRestore {
      return {
        phase: "idle",
        isAllowManagerOpen: false,
        isLocked: false,
        retry: jest.fn(),
        cancel: jest.fn(),
        apps: [],
        listingError: null,
        restoreError: null,
        openFirmwareUpdate: jest.fn(),
        reset: jest.fn(),
        ...overrides,
      };
    }

    function hostFunnelElement(
      flow: FirmwareUpdateWithAppsRestore,
      sessionDevice: DeviceOnboardingSessionDevice | null = null,
      error: string | null = null,
      runOverrides: Partial<DeviceOnboardingQaFunnelProps["run"]> = {},
    ) {
      const host: DeviceOnboardingRunHost = {
        machineState: null,
        context: null,
        sessionDevice,
        send: jest.fn(() => true),
        updateFlow: flow,
        closeFirmwareHandover: jest.fn(),
      };
      const run = fakeRun({ error, ...runOverrides });
      return <DeviceOnboardingFunnel {...funnelProps(run, { error })} host={host} />;
    }

    it("shows the reconnect error and the retry instead of the checks while the device is not back", () => {
      render(hostFunnelElement(updateFlow(), nanoSession, "Unable to reconnect to the device"));

      expect(screen.getByTestId("device-onboarding-qa-error")).toHaveTextContent(
        "Unable to reconnect to the device",
      );
      expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
    });

    it("shows neither the allow manager nor the apps restore while the OS update is not running", () => {
      render(hostFunnelElement(updateFlow()));

      expect(screen.queryByTestId("allow-manager-dialog")).toBeNull();
      expect(screen.queryByTestId("apps-restore-dialog")).toBeNull();
    });

    it("asks the user to allow the manager while the apps are listed", () => {
      render(hostFunnelElement(updateFlow({ phase: "listing", isAllowManagerOpen: true })));

      expect(screen.getByTestId("allow-manager-dialog")).toBeVisible();
      expect(screen.queryByTestId("apps-restore-dialog")).toBeNull();
    });

    it("lists the apps as the update reinstalls them, with the skipped ones noted", () => {
      render(
        hostFunnelElement(
          updateFlow({
            phase: "restoring",
            apps: [
              { name: "Bitcoin", state: "installing" },
              { name: "Dogecoin", state: "skipped" },
            ],
          }),
        ),
      );

      const list = within(screen.getByTestId("apps-restore-list"));
      expect(list.getAllByRole("listitem").map(item => item.getAttribute("data-state"))).toEqual([
        "installing",
        "skipped",
      ]);
      expect(list.getByText("Bitcoin app")).toBeVisible();
    });

    it("hides the apps restore while the allow manager asks for the device during a reconnect", () => {
      render(hostFunnelElement(updateFlow({ phase: "reconnecting", isAllowManagerOpen: true })));

      expect(screen.getByTestId("allow-manager-dialog")).toBeVisible();
      expect(screen.queryByTestId("apps-restore-dialog")).toBeNull();
    });

    it("asks the user to unlock the device while it is locked, and restarts the install from there", () => {
      const flow = updateFlow({ phase: "listing", isLocked: true });
      render(hostFunnelElement(flow));

      fireEvent.click(screen.getByRole("button", { name: "Restart installation" }));

      expect(screen.getByTestId("apps-restore-dialog")).toBeVisible();
      expect(flow.retry).toHaveBeenCalledTimes(1);
    });

    it("keeps naming the device while it reboots and leaves the session", () => {
      const flow = updateFlow({ phase: "listing", isAllowManagerOpen: true });
      const { rerender } = render(hostFunnelElement(flow, nanoSession));
      expect(screen.getByText("My Nano")).toBeVisible();

      rerender(hostFunnelElement(flow, null));

      expect(screen.getByText("My Nano")).toBeVisible();
    });

    it("lets the user leave a locked listing without restarting the installation", () => {
      const flow = updateFlow({ phase: "listing", isLocked: true });
      render(hostFunnelElement(flow));

      fireEvent.click(screen.getByRole("button", { name: "I'll do this later" }));

      expect(flow.cancel).toHaveBeenCalledTimes(1);
      expect(flow.retry).not.toHaveBeenCalled();
    });

    it("offers to retry a failed listing, and to leave it without reinstalling the apps", () => {
      const flow = updateFlow({ phase: "listing", listingError: new Error("listing failed") });
      render(hostFunnelElement(flow));

      fireEvent.click(screen.getByRole("button", { name: "I'll do this later" }));

      expect(flow.cancel).toHaveBeenCalledTimes(1);
      expect(flow.retry).not.toHaveBeenCalled();
    });

    it("suppresses the unlock sheet while the OS update flow is active", () => {
      const flow = updateFlow({ phase: "listing", isLocked: true });
      render(
        hostFunnelElement(flow, nanoSession, null, {
          state: "deviceLocked",
        }),
      );

      expect(screen.queryByTestId("device-onboarding-unlock-sheet")).toBeNull();
      expect(screen.getByTestId("apps-restore-dialog")).toBeVisible();
    });
  });

  describe("unseeded device", () => {
    const unseededContext = { onboardedOnEntry: false } as FakeRun["context"];

    it("should offer the unseeded intro before the genuine check", () => {
      renderFunnel(fakeRun({ state: "awaitingStart", context: unseededContext }));

      expect(screen.getByTestId("device-onboarding-karaoke")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-checks")).toBeNull();
    });

    it("should offer Retry instead of the retained intro when the device drops during the intro", () => {
      const { props, rerenderWith } = renderFunnel(
        fakeRun({ state: "awaitingStart", context: unseededContext }),
      );

      rerenderWith(fakeRun({ state: "awaitingSession", context: unseededContext }));

      expect(screen.queryByTestId("device-onboarding-karaoke")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Retry" }));
      expect(props.onRetry).toHaveBeenCalled();
    });

    it("should show Connecting, not Failed, while Retry reconnects a device that dropped during the intro", () => {
      const run = fakeRun({ state: "awaitingStart", context: unseededContext });
      const { rerenderWith } = renderFunnel(run, { onRetry: undefined });

      rerenderWith(
        fakeRun({ state: "awaitingSession", context: unseededContext, connect: run.connect }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Retry" }));
      expect(run.connect).toHaveBeenCalled();

      rerenderWith(
        fakeRun({
          state: "awaitingSession",
          context: unseededContext,
          status: "connecting",
          connect: run.connect,
        }),
      );

      expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
      expect(screen.getByText("Connecting to your device")).toBeVisible();
    });

    it("should show the setup screen while an unseeded device is in its setup steps", () => {
      renderFunnel(fakeRun({ state: "deviceSetup.pin", context: unseededContext }));

      expect(screen.getByTestId("device-onboarding-setup")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-checks")).toBeNull();
    });

    it("should send CONTINUE automatically when checks succeed on an unseeded run", () => {
      const run = fakeRun({ state: "checks.checksSucceeded", context: unseededContext });
      renderFunnel(run);

      expect(run.send).toHaveBeenCalledWith({ type: "CONTINUE" });
      expect(run.send).toHaveBeenCalledTimes(1);
    });

    it("should reconnect via Setup ReconnectSheet when an unseeded device drops during PIN", () => {
      const pinRun = fakeRun({ state: "deviceSetup.pin", context: unseededContext });
      const { rerenderWith } = renderFunnel(pinRun);

      const droppedRun = fakeRun({
        state: "awaitingSession",
        context: unseededContext,
        connect: pinRun.connect,
      });
      rerenderWith(droppedRun);

      expect(pinRun.connect).toHaveBeenCalledWith("nano-x-id");
      expect(screen.getByTestId("device-onboarding-reconnecting-sheet")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-power-on-sheet")).toBeNull();
    });

    describe("Ledger Sync offer", () => {
      const syncOfferState = (offerLedgerSync = true) =>
        withFlagOverrides({ deviceOnboarding: { enabled: true, params: { offerLedgerSync } } });
      const renderDone = (
        context = unseededContext,
        offerLedgerSync = true,
        device: FakeRun["device"] = nanoSession,
      ) =>
        render(
          <DeviceOnboardingFunnel {...funnelProps(fakeRun({ state: "done", context, device }))} />,
          { initialState: syncOfferState(offerLedgerSync) },
        );

      function renderCompletedSetup(seedPath: SeedPath, recover = true) {
        const snapshot = {
          context: {
            onboardedOnEntry: false,
            deviceModelId: DeviceModelId.NANO_X,
            firmwareVersion: null,
            seedPath,
            offerSync: true,
          },
        } as FakeRun["snapshot"];
        const run = fakeRun({
          state: "done",
          context: unseededContext,
          device: nanoSession,
          snapshot,
        });
        const props = funnelProps(run);
        const view = render(<DeviceOnboardingFunnel {...props} />, {
          initialState: withFlagOverrides({
            deviceOnboarding: { enabled: true, params: { offerLedgerSync: true, recover } },
            protectServicesDesktop: { enabled: true },
            recoverDetailedDrawerOnboarding: { enabled: true },
          }),
        });
        return (device: FakeRun["device"]) =>
          view.rerender(<DeviceOnboardingFunnel {...props} run={{ ...run, device }} />);
      }

      describe("after a new seed", () => {
        beforeEach(() => {
          jest.useFakeTimers();
        });
        afterEach(() => {
          jest.useRealTimers();
        });

        function showRecoverPitch() {
          const rerender = renderCompletedSetup(SeedPath.NewSeed);
          expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
          for (let i = 0; i < 3; i++) act(() => void jest.advanceTimersByTime(2200));
          return rerender;
        }

        it("should wait until Recover is skipped before showing Sync", () => {
          showRecoverPitch();
          fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.skip));
          expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
          expect(screen.queryByTestId(recoverNewSeedTestIds.screen)).toBeNull();
        });

        it("should show Sync after deferring Recover", () => {
          showRecoverPitch();
          fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));
          fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.sheetRemind));
          expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
        });

        it("should decide eligibility only when leaving Recover", () => {
          const rerender = showRecoverPitch();
          rerender(null);
          fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.skip));
          expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
          rerender(nanoSession);
          expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
        });

        it("should offer Sync immediately when Recover is unavailable", () => {
          renderCompletedSetup(SeedPath.NewSeed, false);
          expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
        });
      });

      it("should offer Sync without the new seed Recover pitch after a restore", () => {
        renderCompletedSetup(SeedPath.RestorePhrase);
        expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
        expect(screen.queryByTestId(recoverNewSeedTestIds.screen)).toBeNull();
      });

      it("should offer Ledger Sync over the funnel once an unseeded setup is done", () => {
        renderDone();

        expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
      });

      it("should leave no funnel control reachable while the offer is open", () => {
        renderDone();

        expect(screen.queryByTestId("device-onboarding-checks")).toBeNull();
        expect(screen.queryByTestId("device-onboarding-flow-close")).toBeNull();
      });

      it("should not offer Ledger Sync when the offer is switched off", () => {
        renderDone(unseededContext, false);

        expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
        expect(screen.getByTestId("device-onboarding-checks")).toBeVisible();
      });

      it("should not offer Ledger Sync when the transport was lost before the setup was done", () => {
        renderDone(unseededContext, true, null);

        expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
      });

      it("should not offer Ledger Sync on a seeded device", () => {
        renderDone({ onboardedOnEntry: true } as FakeRun["context"]);

        expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
      });

      it("should not offer Ledger Sync before the setup is done", () => {
        render(
          <DeviceOnboardingFunnel
            {...funnelProps(fakeRun({ state: "deviceSetup.pin", context: unseededContext }))}
          />,
          { initialState: syncOfferState() },
        );

        expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
      });

      it("should end the offer with no side effect when the user closes it", () => {
        const props = funnelProps(
          fakeRun({ state: "done", context: unseededContext, device: nanoSession }),
          {
            applyExits: true,
          },
        );
        render(<DeviceOnboardingFunnel {...props} />, { initialState: syncOfferState() });

        fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));

        expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
        expect(props.onClose).not.toHaveBeenCalled();
        expect(mockNavigate).not.toHaveBeenCalled();
      });
    });

    it("should keep the funnel power-on sheet when a seeded device drops during checks", () => {
      const seededContext = { onboardedOnEntry: true } as FakeRun["context"];
      const checksRun = fakeRun({ state: "checks.checksIdle", context: seededContext });
      const { rerenderWith } = renderFunnel(checksRun);

      rerenderWith(
        fakeRun({
          state: "awaitingSession",
          context: seededContext,
          connect: checksRun.connect,
        }),
      );

      expect(screen.getByTestId("device-onboarding-power-on-sheet")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-reconnecting-sheet")).toBeNull();
    });

    it("should keep Setup and show the failed reconnect sheet when an unseeded drop errors", () => {
      const pinRun = fakeRun({ state: "deviceSetup.pin", context: unseededContext });
      const { rerenderWith } = renderFunnel(pinRun);

      rerenderWith(
        fakeRun({
          state: "awaitingSession",
          context: unseededContext,
          error: "unknown-error",
          connect: pinRun.connect,
        }),
      );

      expect(screen.getByTestId("device-onboarding-reconnect-failed-sheet")).toBeVisible();
      expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    });
  });

  describe("first connection and unhandled errors", () => {
    it("should stay on Connecting instead of flashing Synchronizing on the first connection", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: null, liveDevice: null }));

      expect(screen.getByText("Connecting to your device")).toBeVisible();

      rerenderWith(fakeRun({ state: "readingState", liveDevice: nanoX }));
      expect(screen.getByText("Connecting to your device")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-checks")).toBeNull();

      rerenderWith(fakeRun({ state: "routing", liveDevice: nanoX }));
      expect(screen.getByText("Connecting to your device")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-checks")).toBeNull();
    });

    it("should show Failed with Retry when an unhandled error occurs after the device is known", () => {
      const run = fakeRun({ state: "checks.checksIdle", error: "unknown-error" });
      renderFunnel(run, { onRetry: undefined });

      const retryButton = screen.getByRole("button", { name: "Retry" });
      expect(retryButton).toBeVisible();
      fireEvent.click(retryButton);

      expect(run.connect).toHaveBeenCalledTimes(1);
      expect(run.connect).toHaveBeenCalledWith();
    });
  });
});
