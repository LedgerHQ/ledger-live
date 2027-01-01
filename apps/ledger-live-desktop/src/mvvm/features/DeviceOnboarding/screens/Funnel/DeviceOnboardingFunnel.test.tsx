import React from "react";
import { keyRingTreeSet } from "@domain/entity-key-ring";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { createFakeOnboardingDmk } from "@features/platform-device-onboarding/testing";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  withFlagOverrides,
  within,
} from "tests/testSetup";
import { track, trackPage } from "@shared/analytics";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import {
  OnboardingStep,
  SeedPath,
  type DeviceOnboardingSessionDevice,
} from "@features/platform-device-onboarding";
import { reconnectTimeoutMs } from "@features/flow-device-onboarding";
import {
  quitConfirmationTestIds,
  recoverNewSeedTestIds,
  recoverRestoreTestIds,
  setupTestIds,
  stageTitleTestId,
  syncOfferTestIds,
} from "@features/flow-device-onboarding/testing";
import type { DeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import type { FirmwareUpdateWithAppsRestore } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateWithAppsRestore";
import { useResumeAddAccountAfterOnboarding } from "LLD/features/Portfolio/hooks/useResumeAddAccountAfterOnboarding";
import { setShouldResumeAddAccountAfterOnboarding } from "~/renderer/reducers/onboarding";
import { skipLedgerSyncDialogTestIds } from "../../components/SkipLedgerSyncDialog";
import { DeviceOnboardingFunnel } from "./DeviceOnboardingFunnel";
import { urls } from "~/config/urls";
import { t } from "~/renderer/i18n/init";
import { openURL } from "~/renderer/linking";
import { NEVER, of, throwError } from "rxjs";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import manager from "@ledgerhq/live-common/manager/index";
import { deviceLanguageDialogTestIds } from "../../components/DeviceLanguageDialog";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

jest.mock("LLD/components/DeviceIntentExecutor", () => ({
  DeviceIntentExecutor: () => null,
}));

jest.mock("@ledgerhq/live-common/hw/deviceAccess", () => ({
  ...jest.requireActual("@ledgerhq/live-common/hw/deviceAccess"),
  withDevice: jest.fn(),
}));

const mockNavigate = jest.fn();
const mockOpenAssetFlow = jest.fn();
jest.mock("LLD/features/ModularDialog/hooks/useOpenAssetFlow", () => ({
  useOpenAssetFlow: () => ({ openAssetFlow: mockOpenAssetFlow }),
}));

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

// One actor for the whole test file: the funnel only starts over when the actor changes.
const runActor = { current: {} };

function fakeRun(overrides: Partial<FakeRun> = {}): FakeRun {
  return {
    state: "readingState",
    context: null,
    snapshot: undefined,
    device: null,
    liveDevice: nanoX,
    status: "running",
    error: null,
    actorRef: runActor,
    send: jest.fn(() => true),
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

function renderFunnel(
  run: FakeRun,
  overrides: Partial<DeviceOnboardingQaFunnelProps> = {},
  initialState?: ReturnType<typeof withFlagOverrides>,
) {
  const props = funnelProps(run, overrides);
  const view = render(<DeviceOnboardingFunnel {...props} />, { initialState });
  const rerenderWith = (next: FakeRun) =>
    view.rerender(
      <DeviceOnboardingFunnel {...props} run={next} status={next.status} error={next.error} />,
    );
  return { props, rerenderWith, user: view.user };
}

function finishSetup(
  seedPath: SeedPath | null,
  {
    applyExits = true,
    recover = false,
    wasReadOnlyAtEntry = false,
    hasBeenUpsoldRecover = false,
    detail = false,
    offerLedgerSync = false,
    connected = true,
  } = {},
) {
  const context = {
    onboardedOnEntry: false,
    deviceModelId: DeviceModelId.NANO_X,
    offerSync: false,
  };
  const run = fakeRun({
    state: "deviceSetup.pin",
    device: connected ? nanoSession : null,
    context: context as FakeRun["context"],
    snapshot: {
      // The machine always holds the keys the unseeded funnel reads.
      context: { ...context, seedPath, lastDeviceState: null, recoveryKeyBackupOpen: false },
    } as FakeRun["snapshot"],
  });
  const onDismissFunnel = jest.fn();
  const props = funnelProps(run, { applyExits, onDismissFunnel, wasReadOnlyAtEntry });
  const { rerender, store } = render(<DeviceOnboardingFunnel {...props} />, {
    initialState: {
      ...withFlagOverrides({
        protectServicesDesktop: { enabled: true },
        recoverUpsellPostOnboarding: { enabled: true },
        recoverDetailedDrawerOnboarding: { enabled: detail },
        deviceOnboarding: { enabled: true, params: { recover, offerLedgerSync } },
      }),
      settings: {
        hasCompletedOnboarding: false,
        hasBeenUpsoldRecover,
        onboardingUseCase: null,
      },
    },
  });
  expect(screen.getByTestId("device-onboarding-setup")).toBeVisible();
  rerender(<DeviceOnboardingFunnel {...props} run={{ ...run, state: "done" }} />);
  return { store, onDismissFunnel };
}

const doneEvents = () =>
  jest.mocked(track).mock.calls.filter(([event]) => event === "onboarding_done");
const restorePages = () =>
  jest
    .mocked(trackPage)
    .mock.calls.map(([page]) => page.category)
    .filter(page => page?.startsWith("Restore - "));
const explore = () =>
  screen.getByRole("button", { name: t("deviceOnboarding.karaoke.success.cta") });
const advancePhrase = () => act(() => void jest.advanceTimersByTime(2200));

function advanceRecoverPitch() {
  advancePhrase();
  advancePhrase();
  advancePhrase();
}

describe("DeviceOnboardingFunnel", () => {
  beforeEach(() => {
    jest.mocked(openURL).mockClear();
    mockNavigate.mockClear();
    jest
      .mocked(withDevice)
      .mockImplementation(() => () => throwError(() => new Error("device unreadable")));
    jest.spyOn(manager, "getAvailableLanguagesDevice").mockResolvedValue(["english", "french"]);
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

  describe("unseeded completion", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.mocked(track).mockClear();
      jest.mocked(trackPage).mockClear();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it.each([
      [SeedPath.NewSeed, t("deviceOnboarding.karaoke.success.walletReady"), "new_seed"],
      [SeedPath.RestorePhrase, t("deviceOnboarding.karaoke.success.timeToExplore"), "restore_seed"],
    ] as const)(
      "should finish %s only once on Explore now",
      (seedPath, lastPhrase, seedConfiguration) => {
        const { store } = finishSetup(seedPath);
        advancePhrase();
        expect(screen.getByText(lastPhrase)).toBeVisible();
        expect(screen.queryByRole("button", { name: t("common.close") })).toBeNull();
        expect(doneEvents()).toHaveLength(0);
        expect(store.getState().settings.hasCompletedOnboarding).toBe(false);

        fireEvent.click(explore());
        fireEvent.click(explore());

        expect(doneEvents()).toEqual([
          ["onboarding_done", expect.objectContaining({ seedConfiguration })],
        ]);
        expect(store.getState().settings).toMatchObject({
          hasCompletedOnboarding: true,
          lastOnboardedDevice: nanoX,
          hasBeenUpsoldRecover: false,
        });
        expect(mockNavigate).toHaveBeenCalledTimes(1);
        expect(mockNavigate).toHaveBeenCalledWith("/");
      },
    );

    it("tracks the Sync page and close button when the user skips Sync", () => {
      finishSetup(SeedPath.NewSeed, { offerLedgerSync: true });
      const props = { platform: "lld", seedConfiguration: "new_seed" };
      expect(jest.mocked(trackPage).mock.calls.map(([page]) => page)).toContainEqual(
        expect.objectContaining({ category: "Ledger Sync", props: expect.objectContaining(props) }),
      );

      fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));
      expect(track).toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({ ...props, button: "close" }),
      );
      advancePhrase();
      fireEvent.click(explore());
      expect(doneEvents()[0][1]).toMatchObject({
        ledger_sync_eligibility: "yes",
        ledger_sync_done: "no",
      });
    });

    it("uses the desktop Sync offer for every milestone even when the machine offer is off", () => {
      const { store } = finishSetup(SeedPath.NewSeed, { offerLedgerSync: true });
      const eligible = expect.objectContaining({ ledger_sync_eligibility: "yes" });
      expect(track).toHaveBeenCalledWith("onboarding_started", eligible);
      expect(track).toHaveBeenCalledWith("onboarding_device_setup_finished", eligible);
      expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();

      act(() => {
        store.dispatch(keyRingTreeSet(mockKeyRingTreeRecord()));
      });
      fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));
      advancePhrase();
      fireEvent.click(explore());

      expect(doneEvents()).toEqual([
        [
          "onboarding_done",
          expect.objectContaining({ ledger_sync_eligibility: "yes", ledger_sync_done: "yes" }),
        ],
      ]);
    });

    it("reports no Sync offer when the device is missing at the end of setup", () => {
      finishSetup(SeedPath.RestorePhrase, { offerLedgerSync: true, connected: false });
      expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
      advancePhrase();
      fireEvent.click(explore());

      expect(doneEvents()).toEqual([
        [
          "onboarding_done",
          expect.objectContaining({ ledger_sync_eligibility: "no", ledger_sync_done: "no" }),
        ],
      ]);
    });

    it("saves the device and offers Sync when the user closes the Recover offer", () => {
      const { store } = finishSetup(SeedPath.NewSeed, { recover: true, offerLedgerSync: true });
      advanceRecoverPitch();
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.close));

      expect(store.getState().settings).toMatchObject({
        hasCompletedOnboarding: true,
        lastOnboardedDevice: nanoX,
        hasBeenUpsoldRecover: true,
      });
      expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.objectContaining({ pathname: expect.any(String) }),
        {
          replace: true,
          state: expect.objectContaining({
            setupDevice: nanoX,
            newSeedCompletion: expect.objectContaining({ wasReadOnlyAtEntry: false }),
          }),
        },
      );
      mockNavigate.mockClear();
      expect(doneEvents()).toHaveLength(0);

      fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));
      advancePhrase();
      fireEvent.click(explore());
      expect(doneEvents()).toEqual([
        [
          "onboarding_done",
          expect.objectContaining({ ledger_sync_eligibility: "yes", ledger_sync_done: "no" }),
        ],
      ]);
      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });

    it("lets Portfolio resume Add Account after the first device setup", () => {
      const { store } = finishSetup(SeedPath.NewSeed, { recover: true, wasReadOnlyAtEntry: true });
      act(() => {
        store.dispatch(setShouldResumeAddAccountAfterOnboarding(true));
      });
      advanceRecoverPitch();
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.close));

      expect(screen.getByText(t("deviceOnboarding.karaoke.success.ready"))).toBeVisible();
      expect(mockNavigate).not.toHaveBeenCalledWith("/");
      advancePhrase();
      fireEvent.click(explore());
      act(() => void jest.advanceTimersByTime(0));

      expect(mockNavigate).toHaveBeenCalledWith("/");
      expect(store.getState().settings.hasBeenUpsoldRecover).toBe(true);
      renderHook(useResumeAddAccountAfterOnboarding, { store });
      expect(mockOpenAssetFlow).toHaveBeenCalledTimes(1);
      expect(store.getState().onboarding.shouldResumeAddAccountAfterOnboarding).toBe(false);
    });

    it("only dismisses the Recover offer in QA without exits", () => {
      const { store, onDismissFunnel } = finishSetup(SeedPath.NewSeed, {
        recover: true,
        applyExits: false,
      });
      const before = store.getState().settings;
      advanceRecoverPitch();
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.close));

      expect(onDismissFunnel).toHaveBeenCalledTimes(1);
      expect(store.getState().settings).toEqual(before);
      expect(doneEvents()).toHaveLength(0);
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it.each([
      [SeedPath.NewSeed, "lld-onboarding-24"],
      [SeedPath.RestorePhrase, "lld-restore-24"],
      [SeedPath.RecoveryKey, "lld-restore-24"],
      [null, "lld-onboarding-24"],
    ] as const)(
      "should open the Recover upsell after %s when in-flow Recover is off",
      async (seedPath, source) => {
        finishSetup(seedPath, {
          recover: false,
          wasReadOnlyAtEntry: true,
          hasBeenUpsoldRecover: true,
        });
        expect(screen.queryByTestId(recoverNewSeedTestIds.screen)).toBeNull();
        advancePhrase();
        await act(async () => {
          fireEvent.click(explore());
        });

        expect(mockNavigate).toHaveBeenCalledWith(
          expect.stringContaining(`?redirectTo=upsell&source=${source}&`),
        );
      },
    );

    it.each([
      { seedPath: SeedPath.RestorePhrase, recover: true },
      { seedPath: SeedPath.Recover, recover: true },
      { seedPath: SeedPath.Recover, recover: false },
    ])(
      "should skip the final upsell after $seedPath with recover=$recover",
      async ({ seedPath, recover }) => {
        const { store } = finishSetup(seedPath, { recover, wasReadOnlyAtEntry: true });
        advancePhrase();
        await act(async () => {
          fireEvent.click(explore());
        });

        expect(store.getState().settings.hasBeenUpsoldRecover).toBe(true);
        expect(mockNavigate).not.toHaveBeenCalledWith(expect.stringContaining("/recover/"));
      },
    );

    it("should remember the Recover pitch when skipping it before new seed success", () => {
      const { store } = finishSetup(SeedPath.NewSeed, { recover: true });
      advanceRecoverPitch();
      fireEvent.click(
        screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.skip") }),
      );
      expect(screen.getByText(t("deviceOnboarding.karaoke.success.ready"))).toBeVisible();
      expect(doneEvents()).toHaveLength(0);
      expect(store.getState().settings.hasCompletedOnboarding).toBe(false);

      advancePhrase();
      fireEvent.click(explore());

      expect(store.getState().settings.hasBeenUpsoldRecover).toBe(true);
      expect(doneEvents()).toHaveLength(1);
    });

    it.each([
      { action: "Protect", detail: false },
      { action: "Remind me later", detail: true },
    ])("should not apply $action in a QA run without exits", ({ detail }) => {
      const { store, onDismissFunnel } = finishSetup(SeedPath.NewSeed, {
        applyExits: false,
        recover: true,
        detail,
      });
      const before = store.getState();
      advanceRecoverPitch();
      fireEvent.click(
        screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.protect") }),
      );
      if (detail) {
        fireEvent.click(
          screen.getByRole("button", {
            name: t("deviceOnboarding.karaoke.recover.sheet.remindLater"),
          }),
        );
        advancePhrase();
        fireEvent.click(explore());
      }

      expect(onDismissFunnel).toHaveBeenCalledTimes(1);
      expect(store.getState().settings).toEqual(before.settings);
      expect(store.getState().postOnboarding).toEqual(before.postOnboarding);
      expect(track).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("should dismiss a QA restore without applying exits or showing the new seed pitch", () => {
      const { store, onDismissFunnel } = finishSetup(SeedPath.RestorePhrase, {
        applyExits: false,
        recover: true,
      });
      advancePhrase();
      fireEvent.click(explore());

      expect(onDismissFunnel).toHaveBeenCalledTimes(1);
      expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
      expect(doneEvents()).toHaveLength(0);
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("sends RETRY when continuing setup after closing the Network error dialog on a seeded device", () => {
      const run = fakeRun({
        state: "checks.genuineFailed",
        context: {
          onboardedOnEntry: true,
          genuineFailureKind: "SECURE_CHANNEL_LOST",
        } as unknown as FakeRun["context"],
      });

      renderFunnel(run);

      const networkDialog = screen.getByTestId("device-onboarding-checks-network-sheet");
      expect(networkDialog).toBeVisible();

      fireEvent.click(within(networkDialog).getByText("Close"));

      const quitDialog = screen.getByTestId("device-onboarding-quit-confirmation");
      expect(quitDialog).toBeVisible();

      fireEvent.click(within(quitDialog).getByRole("button", { name: "Continue setup" }));

      expect(run.send).toHaveBeenCalledWith({ type: "RETRY" });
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

    it.each([
      ["GENUINE_CHECK_REFUSED", "Close"],
      ["SECURE_CHANNEL_LOST", "Close"],
    ])(
      "should restart the Genuine Check on Continue setup after %s",
      async (genuineFailureKind, closeLabel) => {
        const context = unseededContext({ genuineFailureKind });
        const run = fakeRun({ state: "checks.genuineFailed", context });
        const { user } = renderFunnel(run);

        await user.click(screen.getByRole("button", { name: closeLabel }));
        expect(screen.getByText("Pause setup now?")).toBeVisible();
        expect(run.send).not.toHaveBeenCalled();

        await user.click(screen.getByRole("button", { name: "Continue setup" }));

        expect(run.send).toHaveBeenCalledTimes(1);
        expect(run.send).toHaveBeenCalledWith({ type: "RETRY" });
        expect(screen.queryByRole("button", { name: "Start Genuine Check" })).toBeNull();
      },
    );

    it("should show the error again on Continue setup after another check failure", async () => {
      const run = fakeRun({
        state: "checks.genuineFailed",
        context: unseededContext({ genuineFailureKind: "GENUINE_CHECK_FAILED" }),
      });
      const { user } = renderFunnel(run);

      await user.click(screen.getByRole("button", { name: "Cancel set up" }));
      await user.click(screen.getByRole("button", { name: "Continue setup" }));

      expect(run.send).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Cancel set up" })).toBeVisible();
      expect(screen.queryByRole("button", { name: "Start Genuine Check" })).toBeNull();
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

    it("should keep checks visible through an unseeded OS reboot and resume after Continue", async () => {
      const run = fakeRun({
        state: "awaitingSessionAfterFirmwareUpdate",
        context: unseededContext({ returningFromFirmwareUpdate: true }),
      });
      const { user, rerenderWith } = renderFunnel(run);

      expect(screen.getByTestId(stageTitleTestId("checks"))).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-power-on-sheet")).toBeNull();
      await user.click(screen.getByRole("button", { name: "Close" }));
      const dialog = screen.getByTestId(quitConfirmationTestIds.sheet);
      expect(within(dialog).getByText(/restart from Genuine & OS check/)).toBeVisible();
      await user.click(within(dialog).getByRole("button", { name: "Continue setup" }));
      expect(screen.queryByTestId(quitConfirmationTestIds.sheet)).toBeNull();
      expect(run.abortFirmwareReconnect).not.toHaveBeenCalled();

      for (const state of ["readingState", "routing", "checks.genuineCheck.running"]) {
        rerenderWith({ ...run, state });
        expect(screen.getByTestId(stageTitleTestId("checks"))).toBeVisible();
      }
    });

    it("should abort the unseeded firmware reconnect only after confirming Leave", async () => {
      const run = fakeRun({
        state: "awaitingSessionAfterFirmwareUpdate",
        context: unseededContext({ returningFromFirmwareUpdate: true }),
      });
      const { user } = renderFunnel(run);

      await user.click(screen.getByRole("button", { name: "Close" }));
      expect(run.abortFirmwareReconnect).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Leave" }));
      expect(run.abortFirmwareReconnect).toHaveBeenCalledTimes(1);
      expect(run.send).not.toHaveBeenCalledWith({ type: "QUIT" });
    });

    it("should abort the reconnect without confirmation after a held-back update", async () => {
      const run = fakeRun({
        state: "awaitingSessionAfterFirmwareUpdate",
        context: unseededContext({ returningFromFirmwareUpdate: true }),
        snapshot: {
          context: {
            updateAfterSetup: true,
            isOnboarded: true,
            firmware: null,
            genuineVerdict: null,
          },
        } as FakeRun["snapshot"],
      });
      const { user } = renderFunnel(run);

      const powerOnSheet = screen.getByTestId("device-onboarding-power-on-sheet");
      await user.click(within(powerOnSheet).getByRole("button", { name: /close/i }));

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

    it("shows the retry instead of the checks while the device is not back", () => {
      render(hostFunnelElement(updateFlow(), nanoSession, "Unable to reconnect to the device"));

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

  describe("unseeded reconnect during the setup (LIVE-44144)", () => {
    const setupContext = {
      onboardedOnEntry: false,
      deviceModelId: DeviceModelId.NANO_X,
      firmwareVersion: "2.8.2",
      currentSetupStep: OnboardingStep.NewDevice,
      lastDeviceState: null,
      recoveryKeyBackupOpen: false,
    } as unknown as FakeRun["context"];
    const setupSnapshot = (isOnboarded: boolean) =>
      ({
        context: {
          onboardedOnEntry: false,
          deviceModelId: DeviceModelId.NANO_X,
          firmwareVersion: "2.8.2",
          isOnboarded,
          genuineVerdict: null,
          firmware: null,
        },
      }) as unknown as FakeRun["snapshot"];

    it("should keep the security step while a reconnect after setup re-runs the checks", () => {
      const { rerenderWith } = renderFunnel(
        fakeRun({
          state: "deviceSetup.newSeed",
          context: setupContext,
          snapshot: setupSnapshot(false),
        }),
      );
      expect(screen.getByText("Security setup")).toBeInTheDocument();

      for (const state of [
        "awaitingSession",
        "readingState",
        "routing",
        "checks.genuineCheck.running",
        "checks.checksSucceeded",
        "deviceSetup.waiting",
      ]) {
        rerenderWith(fakeRun({ state, context: setupContext, snapshot: setupSnapshot(true) }));
        expect(screen.getByText("Security setup")).toBeInTheDocument();
        expect(screen.queryByText("Ledger Genuine Check")).toBeNull();
      }
    });
  });

  describe("unseeded device", () => {
    const unseededContext = { onboardedOnEntry: false } as FakeRun["context"];

    it("should offer the unseeded intro before the genuine check", () => {
      renderFunnel(fakeRun({ state: "awaitingStart", context: unseededContext }));

      expect(screen.getByTestId("device-onboarding-karaoke")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-checks")).toBeNull();
    });

    it.each(["nanoX", "nanoSP"])("should skip the language check for %s", modelId => {
      jest.mocked(withDevice).mockClear();
      renderFunnel(
        fakeRun({
          state: "awaitingStart",
          context: unseededContext,
          liveDevice: { ...nanoX, modelId },
        }),
      );

      expect(withDevice).not.toHaveBeenCalled();
      expect(screen.getByTestId("device-onboarding-karaoke")).toBeVisible();
    });

    it.each(["stax", "europa", "apex"])(
      "should hold the intro during the language check for %s",
      modelId => {
        jest.mocked(withDevice).mockImplementation(() => () => NEVER);

        renderFunnel(
          fakeRun({
            state: "awaitingStart",
            context: unseededContext,
            liveDevice: { deviceId: "usb-id", modelId, wired: true },
          }),
        );

        expect(withDevice).toHaveBeenCalledWith("usb-id");
        expect(screen.queryByTestId("device-onboarding-karaoke")).toBeNull();
      },
    );

    it("checks the language again for a new actor on the same USB port", async () => {
      jest
        .mocked(withDevice)
        .mockClear()
        .mockReturnValue((() => of({ languageId: 0 })) as ReturnType<typeof withDevice>);
      const run = fakeRun({
        state: "awaitingStart",
        context: unseededContext,
        liveDevice: { deviceId: "usb-id", modelId: "stax", wired: true },
      });
      const props = funnelProps(run);
      const { rerender } = render(<DeviceOnboardingFunnel {...props} />, {
        initialState: { settingsLanguage: { language: "fr" } },
      });
      fireEvent.click(await screen.findByTestId(deviceLanguageDialogTestIds.dontChange));
      expect(screen.getByTestId("device-onboarding-karaoke")).toBeVisible();

      rerender(<DeviceOnboardingFunnel {...props} run={{ ...run, state: "awaitingSession" }} />);
      const nextRun = { ...run, actorRef: { current: {} } } as FakeRun;
      rerender(<DeviceOnboardingFunnel {...props} run={nextRun} />);
      expect(await screen.findByTestId(deviceLanguageDialogTestIds.dialog)).toBeVisible();
      expect(withDevice).toHaveBeenCalledTimes(2);
      expect(screen.queryByTestId("device-onboarding-karaoke")).toBeNull();
    });

    it("should show the intro, not the offer, when the device drops after the install started", async () => {
      jest
        .mocked(withDevice)
        .mockReturnValueOnce((() => of({ languageId: 0 })) as ReturnType<typeof withDevice>);
      const run = fakeRun({
        state: "awaitingStart",
        context: unseededContext,
        liveDevice: { deviceId: "usb-id", modelId: "stax", wired: true },
      });
      const props = funnelProps(run);
      const { rerender } = render(<DeviceOnboardingFunnel {...props} />, {
        initialState: { settingsLanguage: { language: "fr" } },
      });
      fireEvent.click(await screen.findByTestId(deviceLanguageDialogTestIds.change));

      rerender(<DeviceOnboardingFunnel {...props} run={{ ...run, state: "awaitingSession" }} />);
      rerender(<DeviceOnboardingFunnel {...props} />);
      expect(screen.queryByTestId(deviceLanguageDialogTestIds.dialog)).toBeNull();
      expect(screen.getByTestId("device-onboarding-karaoke")).toBeVisible();
    });

    it("offers French before the intro and does not ask again after unlock", async () => {
      jest
        .mocked(withDevice)
        .mockReturnValueOnce((() => of({ languageId: 0 })) as ReturnType<typeof withDevice>);
      const run = fakeRun({
        state: "awaitingStart",
        context: unseededContext,
        liveDevice: { deviceId: "usb-id", modelId: "stax", wired: true },
      });
      const props = funnelProps(run);
      const { rerender } = render(<DeviceOnboardingFunnel {...props} />, {
        initialState: { settingsLanguage: { language: "fr" } },
      });

      const skip = await screen.findByTestId(deviceLanguageDialogTestIds.dontChange);
      expect(screen.queryByTestId("device-onboarding-karaoke")).toBeNull();
      fireEvent.click(skip);
      expect(screen.getByTestId("device-onboarding-karaoke")).toBeVisible();

      rerender(<DeviceOnboardingFunnel {...props} run={{ ...run, state: "deviceLocked" }} />);
      rerender(<DeviceOnboardingFunnel {...props} />);
      expect(screen.queryByTestId(deviceLanguageDialogTestIds.dialog)).toBeNull();
      expect(screen.getByTestId("device-onboarding-karaoke")).toBeVisible();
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
          advanceRecoverPitch();
          return rerender;
        }

        it("should wait until Recover is skipped before showing Sync", () => {
          showRecoverPitch();
          fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.skip));
          expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
          expect(screen.queryByTestId(recoverNewSeedTestIds.screen)).toBeNull();
          expect(screen.queryByText(t("deviceOnboarding.karaoke.success.ready"))).toBeNull();
          fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));
          expect(screen.getByText(t("deviceOnboarding.karaoke.success.ready"))).toBeVisible();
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
        fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));
        expect(screen.getByText(t("deviceOnboarding.karaoke.success.allSet"))).toBeVisible();
      });

      it("should offer Ledger Sync over the funnel once an unseeded setup is done", () => {
        renderDone();

        expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
        expect(screen.getByTestId(syncOfferTestIds.glow)).toBeInTheDocument();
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

  describe("seeded Ledger Sync offer", () => {
    const seededContext = { onboardedOnEntry: true } as FakeRun["context"];

    function renderOffer({
      applyExits = true,
      device = nanoSession,
      state = "syncOffer",
    }: { applyExits?: boolean; device?: FakeRun["device"]; state?: string } = {}) {
      const props = funnelProps(fakeRun({ state, context: seededContext, device }), {
        applyExits,
        wasReadOnlyAtEntry: false,
      });
      const view = render(<DeviceOnboardingFunnel {...props} />, {
        initialState: {
          ...withFlagOverrides({ deviceOnboarding: { enabled: true, params: {} } }),
          settings: { hasCompletedOnboarding: false },
        },
      });
      return { ...view, props };
    }

    it("should offer Ledger Sync once the machine reaches its sync offer", () => {
      renderOffer();

      expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-checks")).toBeNull();
    });

    it("should show the seeded offer without the glow of the unseeded one", () => {
      renderOffer();

      expect(screen.queryByTestId(syncOfferTestIds.glow)).toBeNull();
    });

    it("should not offer Ledger Sync while the checks run", () => {
      renderOffer({ state: "checks.checksIdle" });

      expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
    });

    it("should complete onboarding when the user closes the offer", async () => {
      const { user, store } = renderOffer();

      await user.click(screen.getByTestId(syncOfferTestIds.quit));

      expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });

    it("should complete onboarding when the user confirms skipping", async () => {
      const { user, store } = renderOffer();

      await user.click(screen.getByTestId(syncOfferTestIds.skip));
      expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
      await user.click(await screen.findByTestId(skipLedgerSyncDialogTestIds.confirm));

      expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
      expect(mockNavigate).toHaveBeenCalledTimes(1);
    });

    it("should keep the offer when the user goes back from the skip confirmation", async () => {
      const { user, store } = renderOffer();

      await user.click(screen.getByTestId(syncOfferTestIds.skip));
      await user.click(await screen.findByTestId(skipLedgerSyncDialogTestIds.goBack));

      expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
      expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("should still let the user skip when the device dropped during the offer", async () => {
      const { user, store } = renderOffer({ device: null });

      await user.click(screen.getByTestId(syncOfferTestIds.quit));

      expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
    });

    it("should only dismiss the funnel, and save nothing, when exits are not applied", async () => {
      const { user, store, props } = renderOffer({ applyExits: false });

      await user.click(screen.getByTestId(syncOfferTestIds.quit));

      expect(props.onClose).toHaveBeenCalledTimes(1);
      expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe("unseeded Nano held back until seeded", () => {
    // The host reads the hold from the machine snapshot, so both the run and the snapshot carry the
    // unseeded Nano's firmware and entry state.
    // The machine always holds the keys the unseeded funnel reads on every state.
    const unseededNano = {
      onboardedOnEntry: false,
      firmwareVersion: "2.4.0",
      deviceModelId: "nanoX",
      lastDeviceState: null,
      recoveryKeyBackupOpen: false,
    };
    const heldBackContext = unseededNano as unknown as FakeRun["context"];
    const heldBackSnapshot = {
      context: { ...unseededNano, isOnboarded: false, genuineVerdict: null },
    } as unknown as FakeRun["snapshot"];
    const afterSetupContext = {
      ...unseededNano,
      updateAfterSetup: true,
    } as unknown as FakeRun["context"];
    const seededSnapshot = {
      context: {
        ...unseededNano,
        isOnboarded: true,
        updateAfterSetup: true,
        genuineVerdict: null,
        firmware: null,
      },
    } as unknown as FakeRun["snapshot"];

    function seededWithFirmware(kind: "upToDate" | "declined" | "skipped") {
      return {
        context: {
          ...(seededSnapshot as unknown as { context: object }).context,
          firmware: { kind },
        },
      } as unknown as FakeRun["snapshot"];
    }

    it.each([
      ["1/5", "Ledger Genuine Check", "checks.genuineCheck.running"],
      ["2/5", "Set up choice", "deviceSetup.setupChoice"],
      ["3/5", "PIN creation", "deviceSetup.pin"],
      ["4/5", "Security setup", "deviceSetup.newSeed"],
    ])("should show step %s, %s, during %s", (label, title, state) => {
      renderFunnel(fakeRun({ state, context: heldBackContext, snapshot: heldBackSnapshot }));

      expect(screen.getByTestId("device-onboarding-setup")).toBeVisible();
      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-label", label);
      expect(screen.getByText(title)).toBeVisible();
    });

    it("should describe the genuine check while it runs and once it passes", () => {
      const { rerenderWith } = renderFunnel(
        fakeRun({
          state: "checks.genuineCheck.running",
          context: heldBackContext,
          snapshot: heldBackSnapshot,
        }),
      );

      expect(screen.getByText(t("deviceOnboarding.setup.genuine.description"))).toBeVisible();

      rerenderWith(
        fakeRun({
          state: "checks.checksSucceeded",
          context: heldBackContext,
          snapshot: heldBackSnapshot,
        }),
      );

      expect(
        screen.getByText(t("deviceOnboarding.setup.genuine.successDescription")),
      ).toBeVisible();
      expect(screen.getByTestId("device-onboarding-setup-stage-success")).toBeVisible();
    });

    it("should run the OS version check after the setup as the last step", () => {
      renderFunnel(
        fakeRun({
          state: "postSetupFirmware.firmwareCheck",
          context: afterSetupContext,
          snapshot: seededSnapshot,
        }),
      );

      expect(screen.getByTestId("device-onboarding-setup")).toBeVisible();
      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-label", "5/5");
      expect(screen.getByText("Ledger OS version check")).toBeVisible();
      expect(screen.getByText("Checking...")).toBeVisible();
    });

    it("should offer the OS update on the last step and start it", () => {
      const run = fakeRun({
        state: "postSetupFirmware.firmwareUpdateOffered",
        context: {
          ...unseededNano,
          updateAfterSetup: true,
          availableFirmwareVersion: "2.8.2",
        } as unknown as FakeRun["context"],
        snapshot: seededSnapshot,
      });
      renderFunnel(run);

      const offer = within(screen.getByTestId("device-onboarding-update-offer-sheet"));
      expect(screen.getByRole("progressbar", { hidden: true })).toHaveAttribute(
        "aria-label",
        "5/5",
      );
      expect(offer.getByText("Ledger OS update is ready")).toBeVisible();
      expect(offer.getByText("2.4.0", { exact: false })).toBeVisible();
      expect(offer.getByText("2.8.2", { exact: false })).toBeVisible();

      fireEvent.click(screen.getByTestId("device-onboarding-update-offer-update"));

      expect(run.send).toHaveBeenCalledWith({ type: "USER_ACCEPT" });
    });

    it("should mark the OS version check done when the version is up to date", () => {
      renderFunnel(
        fakeRun({
          state: "setupExit",
          context: afterSetupContext,
          snapshot: seededWithFirmware("upToDate"),
        }),
      );

      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-label", "5/5");
      expect(screen.getByText("Ledger OS version check")).toBeVisible();
      expect(screen.getByTestId("device-onboarding-setup-stage-success")).toBeVisible();
      expect(
        screen.queryByText(t("deviceOnboarding.setup.checks.notUpToDateDescription")),
      ).toBeNull();
      expect(screen.queryByText("Checking...")).toBeNull();
    });

    it("should end the OS version check as not up-to-date once the update offer is declined", () => {
      renderFunnel(
        fakeRun({
          state: "setupExit",
          context: afterSetupContext,
          snapshot: seededWithFirmware("declined"),
        }),
      );

      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-label", "5/5");
      expect(
        screen.getByText(t("deviceOnboarding.setup.checks.notUpToDateDescription")),
      ).toBeVisible();
    });

    it("should not mark the device as not up-to-date when a failed OS version check is skipped", () => {
      renderFunnel(
        fakeRun({
          state: "setupExit",
          context: afterSetupContext,
          snapshot: seededWithFirmware("skipped"),
        }),
      );

      expect(screen.getByText("Ledger OS version check")).toBeVisible();
      expect(
        screen.queryByText(t("deviceOnboarding.setup.checks.notUpToDateDescription")),
      ).toBeNull();
    });

    it("should keep the OS version check on screen while the device reboots after the update", () => {
      const { rerenderWith } = renderFunnel(
        fakeRun({
          state: "postSetupFirmware.firmwareCheck",
          context: afterSetupContext,
          snapshot: seededSnapshot,
        }),
      );

      rerenderWith(
        fakeRun({
          state: "awaitingSessionAfterFirmwareUpdate",
          context: afterSetupContext,
          snapshot: seededSnapshot,
        }),
      );

      expect(screen.getByTestId("device-onboarding-power-on-sheet")).toBeVisible();
      expect(screen.getByRole("progressbar", { hidden: true })).toHaveAttribute(
        "aria-label",
        "5/5",
      );
      expect(screen.queryByTestId("device-onboarding-checks")).toBeNull();
    });

    it("should offer Try again and skip the OS update when the OS version check fails", () => {
      const run = fakeRun({
        state: "postSetupFirmware.firmwareCheckFailed",
        context: afterSetupContext,
        snapshot: seededSnapshot,
      });
      renderFunnel(run);

      expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
      fireEvent.click(screen.getByRole("button", { name: "Skip Ledger OS update" }));

      expect(run.send).toHaveBeenCalledWith({ type: "SKIP" });
      expect(run.send).not.toHaveBeenCalledWith({ type: "RETRY" });
    });

    it("should try the OS version check again when it fails", () => {
      const run = fakeRun({
        state: "postSetupFirmware.firmwareCheckFailed",
        context: afterSetupContext,
        snapshot: seededSnapshot,
      });
      renderFunnel(run);

      fireEvent.click(screen.getByRole("button", { name: "Try again" }));

      expect(run.send).toHaveBeenCalledWith({ type: "RETRY" });
      expect(run.send).not.toHaveBeenCalledWith({ type: "SKIP" });
    });

    it("should leave the setup without the quit confirmation once the genuine check of this session passed", () => {
      const run = fakeRun({
        state: "postSetupFirmware.firmwareCheck",
        context: afterSetupContext,
        snapshot: {
          context: {
            ...(seededSnapshot as unknown as { context: object }).context,
            sessionId: "session-1",
            genuineVerdict: { sessionId: "session-1", isGenuine: true },
          },
        } as unknown as FakeRun["snapshot"],
      });
      renderFunnel(run);

      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      expect(screen.queryByTestId("device-onboarding-quit-confirmation")).toBeNull();
      expect(run.send).toHaveBeenCalledWith({ type: "QUIT" });
    });

    it("should ask to leave before the genuine check of this session passes", () => {
      const run = fakeRun({
        state: "postSetupFirmware.firmwareCheck",
        context: afterSetupContext,
        snapshot: seededSnapshot,
      });
      renderFunnel(run);

      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      expect(screen.getByTestId("device-onboarding-quit-confirmation")).toBeVisible();
      expect(run.send).not.toHaveBeenCalledWith({ type: "QUIT" });
    });

    it("should not show the OS version check on a touchscreen device", () => {
      const stax = { ...nanoX, deviceId: "stax-id", deviceName: "Stax", modelId: "stax" };
      renderFunnel(
        fakeRun({
          state: "postSetupFirmware.firmwareCheck",
          liveDevice: stax,
          context: {
            ...afterSetupContext,
            deviceModelId: "stax",
          } as FakeRun["context"],
          snapshot: seededSnapshot,
        }),
      );

      expect(screen.queryByTestId("device-onboarding-setup")).toBeNull();
      expect(screen.queryByText("Ledger OS version check")).toBeNull();
    });

    it("should keep four steps, without the OS version check, on a Nano that can update before it is seeded", () => {
      const current = {
        onboardedOnEntry: false,
        firmwareVersion: "2.8.2",
        deviceModelId: "nanoX",
        lastDeviceState: null,
        recoveryKeyBackupOpen: false,
      };
      renderFunnel(
        fakeRun({
          state: "deviceSetup.pin",
          context: current as unknown as FakeRun["context"],
          snapshot: {
            context: { ...current, isOnboarded: false },
          } as unknown as FakeRun["snapshot"],
        }),
      );

      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-label", "3/4");
      expect(screen.getByText("PIN creation")).toBeVisible();
      expect(screen.queryByText("Ledger OS version check")).toBeNull();
    });
  });

  describe("first connection and unhandled errors", () => {
    it("should keep the initial connection free of text until the device is identified", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: null, liveDevice: null }));

      expect(screen.queryByRole("heading")).toBeNull();
      expect(screen.getByRole("button", { name: "Close" })).toBeVisible();

      rerenderWith(fakeRun({ state: "readingState", liveDevice: nanoX }));
      expect(screen.queryByRole("heading")).toBeNull();
      expect(screen.queryByTestId("device-onboarding-checks")).toBeNull();

      rerenderWith(fakeRun({ state: "routing", liveDevice: nanoX }));
      expect(screen.queryByRole("heading")).toBeNull();
      expect(screen.queryByTestId("device-onboarding-checks")).toBeNull();
    });

    it("should show only the device dialog over the blank connection screen", () => {
      const { rerenderWith } = renderFunnel(fakeRun());

      rerenderWith(fakeRun({ state: "deviceBusy" }));

      expect(screen.getByLabelText("Continue on your Ledger Nano X")).toBeVisible();
      expect(screen.queryByText("Connecting to your device")).toBeNull();
      expect(screen.queryByTestId("device-onboarding-flow-close")).toBeNull();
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

  describe("Recover restore", () => {
    const restoreContext = { onboardedOnEntry: false, deviceModelId: DeviceModelId.NANO_X };
    const recoverEnabled = withFlagOverrides({
      protectServicesDesktop: { enabled: true, params: { protectId: "protect-prod" } },
    });
    const restoreRun = (overrides: Partial<FakeRun> = {}) => {
      const dmk = Object.assign(createFakeOnboardingDmk().dmk, {
        listConnectedDevices: () => [
          { sessionId: "other-session", id: "other-id", modelId: DeviceModelId.NANO_X },
          { sessionId: nanoSession.sessionId, id: "replugged-id", modelId: DeviceModelId.NANO_X },
        ],
      });
      const context = {
        ...restoreContext,
        currentSetupStep:
          overrides.state === "deviceSetup.restoreChoice"
            ? OnboardingStep.SetupChoiceRestore
            : OnboardingStep.RecoverRestore,
      };
      return fakeRun({
        state: "deviceSetup.restoreRecover",
        context: context as FakeRun["context"],
        snapshot: {
          context: {
            ...context,
            dmk,
            sessionId: nanoSession.sessionId,
            seedPath: SeedPath.Recover,
            lastDeviceState: null,
          },
        } as FakeRun["snapshot"],
        device: nanoSession,
        ...overrides,
      });
    };

    beforeEach(() => {
      jest.mocked(trackPage).mockClear();
    });

    it("should show the Recover restore screen on the restore step of an unseeded device", () => {
      renderFunnel(restoreRun(), {}, recoverEnabled);

      expect(screen.getByTestId(recoverRestoreTestIds.screen)).toBeVisible();
      expect(screen.queryByTestId(setupTestIds.screen)).toBeNull();
    });

    it("should open Recover with the current USB id after replug", () => {
      renderFunnel(restoreRun(), { applyExits: true }, recoverEnabled);

      fireEvent.click(screen.getByTestId(recoverRestoreTestIds.continue));

      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringMatching(/^\/recover\/protect-prod\?/),
        { state: { deviceId: "replugged-id", restoreDeviceModelId: nanoX.modelId } },
      );
    });

    it("should dismiss the QA funnel without navigating when applyExits is off", () => {
      const onDismissFunnel = jest.fn();
      const { props } = renderFunnel(
        restoreRun(),
        { applyExits: false, onDismissFunnel },
        recoverEnabled,
      );

      fireEvent.click(screen.getByTestId(recoverRestoreTestIds.continue));

      expect(onDismissFunnel).toHaveBeenCalledTimes(1);
      expect(props.onClose).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("should fall back to onClose when the QA funnel has no dismissal handler", () => {
      const { props } = renderFunnel(restoreRun(), { applyExits: false }, recoverEnabled);

      fireEvent.click(screen.getByTestId(recoverRestoreTestIds.continue));

      expect(props.onClose).toHaveBeenCalledTimes(1);
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("should not open Recover with the last known device after losing the session", () => {
      const { rerenderWith } = renderFunnel(restoreRun(), { applyExits: true }, recoverEnabled);
      rerenderWith(restoreRun({ device: null }));

      fireEvent.click(screen.getByTestId(recoverRestoreTestIds.continue));

      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("should show the restore choice on Close, without quitting", () => {
      const run = restoreRun();
      renderFunnel(run, {}, recoverEnabled);

      fireEvent.click(screen.getByTestId(recoverRestoreTestIds.close));

      expect(screen.queryByTestId(recoverRestoreTestIds.screen)).toBeNull();
      expect(screen.getByTestId(setupTestIds.screen)).toBeVisible();
      expect(run.send).not.toHaveBeenCalledWith({ type: "QUIT" });
    });

    it.each(["deviceLocked", "awaitingSession"])(
      "should keep Recover closed after %s until the device selects it again",
      state => {
        const run = restoreRun();
        const { rerenderWith } = renderFunnel(run, {}, recoverEnabled);
        fireEvent.click(screen.getByTestId(recoverRestoreTestIds.close));

        rerenderWith({ ...run, state, device: state === "awaitingSession" ? null : nanoSession });
        rerenderWith({ ...run, state: "readingState" });
        if (state === "awaitingSession") rerenderWith({ ...run, state: "checks.checksIdle" });
        rerenderWith({ ...run, state: "deviceSetup.waiting" });
        rerenderWith(run);

        expect(screen.queryByTestId(recoverRestoreTestIds.screen)).toBeNull();
        expect(screen.getByTestId(setupTestIds.screen)).toBeVisible();

        rerenderWith(restoreRun({ state: "deviceSetup.restoreChoice" }));
        rerenderWith(run);
        expect(screen.getByTestId(recoverRestoreTestIds.screen)).toBeVisible();
      },
    );

    it("should track Recover on entry and the restore choice on Close", () => {
      renderFunnel(restoreRun(), { applyExits: true }, recoverEnabled);
      expect(restorePages()).toEqual(["Restore - Ledger Recover"]);

      fireEvent.click(screen.getByTestId(recoverRestoreTestIds.close));

      expect(restorePages()).toEqual(["Restore - Ledger Recover", "Restore - choice of setup"]);
    });

    it("should skip the Recover restore screen when the Recover service is off", () => {
      renderFunnel(restoreRun(), { applyExits: true });

      expect(screen.queryByTestId(recoverRestoreTestIds.screen)).toBeNull();
      expect(screen.getByTestId(setupTestIds.screen)).toBeVisible();
      expect(restorePages()).toEqual(["Restore - choice of setup"]);
    });

    it("should not show the Recover restore screen on a seeded device", () => {
      renderFunnel(
        restoreRun({ context: { onboardedOnEntry: true } as FakeRun["context"] }),
        {},
        recoverEnabled,
      );

      expect(screen.queryByTestId(recoverRestoreTestIds.screen)).toBeNull();
    });
  });
});
