import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { DeviceModelId as LedgerModelId } from "@ledgerhq/types-devices";
import { OnboardingStep } from "@ledgerhq/live-common/hw/extractOnboardingState";
import { OnboardingStep as SetupStep, SeedPath } from "@features/platform-device-onboarding";
import { recoverNewSeedTestIds, syncOfferTestIds } from "@features/flow-device-onboarding/testing";
import { FEATURE_FLAGS_DEFAULTS } from "@shared/feature-flags";
import { RecoverRouteGuard } from "LLD/features/LargeScreenUpsell/RecoverTriggerModal/RecoverRouteGuard";
import { act, fireEvent, render, screen, withFlagOverrides } from "tests/testSetup";
import { t } from "~/renderer/i18n/init";
import { useDeepLinkHandler } from "~/renderer/hooks/useDeeplinking/useDeepLinkHandler";
import RecoverPlayer from "~/renderer/screens/recover/Player";
import { RecoverRestoreRoutes } from "../../components/RecoverRestoreRoutes";
import { DEVICE_ONBOARDING_CONNECT_ROUTE } from "../../utils/routes";
import { DeviceOnboardingFunnel, type DeviceOnboardingFunnelProps } from "./DeviceOnboardingFunnel";

const mockPoll = jest.fn();
jest.mock("@ledgerhq/live-common/onboarding/hooks/useOnboardingStatePolling", () => ({
  useOnboardingStatePolling: (input: unknown) => mockPoll(input),
}));
jest.mock("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index"),
  useLocalLiveAppManifest: () => ({ id: "protect-test" }),
}));
jest.mock("~/renderer/components/WebRecoverPlayer", () => ({
  __esModule: true,
  default: ({ onClose }: { onClose: () => void }) => (
    <button onClick={onClose}>Close Recover</button>
  ),
}));

function CurrentRoute() {
  const { pathname, search } = useLocation();
  const { handler } = useDeepLinkHandler();
  return (
    <>
      <output data-testid="route">{pathname + search}</output>
      <button onClick={() => handler("ledgerlive://recover/protect-test?step=2", false)}>
        Open email link
      </button>
      <button onClick={() => handler("ledgerlive://post-onboarding?device=nanoX", false)}>
        Post-onboarding link
      </button>
      <button onClick={() => handler("ledgerlive://portfolio", false)}>Portfolio link</button>
      <button onClick={() => handler("ledgerlive://", false)}>Home link</button>
    </>
  );
}

function renderSetup({
  recover = true,
  services = true,
  applyExits = true,
  nanoSOnly = false,
  newSeed = false,
  offerLedgerSync = false,
} = {}) {
  const send = jest.fn(() => true);
  const actorRef = { current: null };
  const device = { deviceId: "setup-id", modelId: "nanoX", wired: true };
  const tree = (
    pollingPaused: boolean,
    state = newSeed ? "done" : "deviceSetup.restoreRecover",
  ) => {
    const context = {
      deviceModelId: DeviceModelId.NANO_X,
      onboardedOnEntry: false,
      currentSetupStep: newSeed
        ? null
        : state === "deviceSetup.pin"
          ? SetupStep.Pin
          : SetupStep.RecoverRestore,
      pollingPaused,
    };
    const run: DeviceOnboardingFunnelProps["run"] = {
      state,
      context: context as DeviceOnboardingFunnelProps["run"]["context"],
      snapshot: {
        context: {
          ...context,
          seedPath: newSeed ? SeedPath.NewSeed : SeedPath.Recover,
          lastDeviceState: null,
        },
      } as DeviceOnboardingFunnelProps["run"]["snapshot"],
      liveDevice: device,
      device:
        state === "awaitingSession"
          ? null
          : { sessionId: "setup-session", modelId: "nanoX", wired: true, name: "Nano X" },
      status: "running",
      error: null,
      actorRef,
      send,
      connect: jest.fn(),
      abortFirmwareReconnect: jest.fn(),
    };
    return (
      <>
        <CurrentRoute />
        <RecoverRestoreRoutes
          player={
            <RecoverRouteGuard>
              <RecoverPlayer />
            </RecoverRouteGuard>
          }
        >
          <Route
            path="/onboarding/*"
            element={
              <Routes>
                <Route
                  path="device-onboarding"
                  element={
                    <DeviceOnboardingFunnel
                      run={run}
                      status={run.status}
                      error={null}
                      wasReadOnlyAtEntry
                      applyExits={applyExits}
                      canContinue={false}
                      onContinue={jest.fn()}
                      onRetry={jest.fn()}
                      onClose={jest.fn()}
                    />
                  }
                />
              </Routes>
            }
          />
        </RecoverRestoreRoutes>
      </>
    );
  };
  const upsell = FEATURE_FLAGS_DEFAULTS.largeScreenUpsell.params;
  if (!upsell) throw new Error("Missing large screen upsell settings");
  const view = render(tree(false), {
    initialRoute: DEVICE_ONBOARDING_CONNECT_ROUTE,
    initialState: {
      ...withFlagOverrides({
        deviceOnboarding: { enabled: true, params: { recover, offerLedgerSync } },
        recoverDetailedDrawerOnboarding: { enabled: false },
        protectServicesDesktop: {
          enabled: services,
          params: {
            ...FEATURE_FLAGS_DEFAULTS.protectServicesDesktop.params,
            protectId: "protect-test",
          },
        },
        largeScreenUpsell: {
          enabled: true,
          params: {
            ...upsell,
            banners: { ...upsell.banners, "recover-page-block-nano-s-only": true },
          },
        },
      }),
      settings: {
        hasCompletedOnboarding: false,
        devicesModelList: nanoSOnly ? [LedgerModelId.nanoS] : [],
      },
    },
  });
  return {
    send,
    store: view.store,
    user: view.user,
    update: (paused: boolean, state?: string) => view.rerender(tree(paused, state)),
  };
}

describe("Recover during setup", () => {
  beforeEach(() => {
    mockPoll.mockReset().mockReturnValue({ onboardingState: null });
  });

  describe("after a new wallet", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it.each([
      { close: "Close Recover", offerLedgerSync: true },
      { close: "Post-onboarding link", offerLedgerSync: true },
      { close: "Portfolio link", offerLedgerSync: true },
      { close: "Home link", offerLedgerSync: false },
    ])("resumes the same setup with $close", ({ close, offerLedgerSync }) => {
      const { send, store } = renderSetup({ newSeed: true, offerLedgerSync });
      const host = screen.getByTestId("device-onboarding-flow-host");
      for (let i = 0; i < 3; i++) act(() => void jest.advanceTimersByTime(2200));
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));

      expect(screen.getByTestId("route")).toHaveTextContent(
        "/recover/protect-test?redirectTo=upsell",
      );
      expect(store.getState().settings).toMatchObject({
        hasCompletedOnboarding: true,
        lastOnboardedDevice: { deviceId: "setup-id" },
        hasBeenUpsoldRecover: true,
      });
      expect(mockPoll).toHaveBeenCalledWith(expect.objectContaining({ stopPolling: true }));
      expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
      if (close !== "Portfolio link") {
        fireEvent.click(screen.getByRole("button", { name: "Open email link" }));
      }
      fireEvent.click(screen.getByRole("button", { name: close }));

      expect(screen.getByTestId("route")).toHaveTextContent(DEVICE_ONBOARDING_CONNECT_ROUTE);
      expect(screen.getByTestId("device-onboarding-flow-host")).toBe(host);
      expect(send).not.toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
      const nextScreen = offerLedgerSync
        ? screen.getByTestId(syncOfferTestIds.screen)
        : screen.getByText(t("deviceOnboarding.karaoke.success.ready"));
      expect(nextScreen).toBeVisible();
    });
  });

  it("waits for polling to stop and returns to the same setup without opening twice", async () => {
    const { send, update, user } = renderSetup();
    const host = screen.getByTestId("device-onboarding-flow-host");
    expect(send).toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
    expect(mockPoll).not.toHaveBeenCalled();

    update(true);
    expect(screen.getByTestId("route")).toHaveTextContent(
      "/recover/protect-test?redirectTo=restore&source=lld-onboarding-24",
    );
    expect(mockPoll).toHaveBeenCalledWith(
      expect.objectContaining({
        device: expect.objectContaining({ deviceId: "setup-id" }),
        stopPolling: false,
      }),
    );
    expect(send).not.toHaveBeenCalledWith({ type: "RESUME_POLLING" });

    await user.click(screen.getByRole("button", { name: "Close Recover" }));
    update(false);
    expect(screen.getByTestId("route")).toHaveTextContent(DEVICE_ONBOARDING_CONNECT_ROUTE);
    expect(screen.getByTestId("device-onboarding-flow-host")).toBe(host);
    expect(send.mock.calls).toEqual([[{ type: "PAUSE_POLLING" }], [{ type: "RESUME_POLLING" }]]);
  });

  it("moves focus to Recover and back without replacing the setup controls", async () => {
    const { update, user } = renderSetup();
    const closeSetup = screen.getByTestId("device-onboarding-setup-close");
    closeSetup.focus();
    expect(closeSetup).toHaveFocus();

    update(true);
    expect(closeSetup.closest("[inert]")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    const recover = screen.getByRole("region", { name: "Ledger Recover" });
    expect(recover).toHaveFocus();
    await user.tab();
    const closeRecover = screen.getByRole("button", { name: "Close Recover" });
    expect(closeRecover).toHaveFocus();

    await user.click(closeRecover);
    expect(closeSetup.closest("[inert]")).toBeNull();
    expect(closeSetup).toHaveFocus();
  });

  it("waits until Recover closes to show the unlock dialog", async () => {
    const { update, user } = renderSetup();
    update(true);
    update(true, "deviceLocked");
    expect(screen.queryByTestId("device-onboarding-unlock-sheet")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Close Recover" }));
    expect(await screen.findByTestId("device-onboarding-unlock-sheet")).toBeVisible();
  });

  it.each(["deviceLocked", "awaitingSession"])(
    "keeps Recover closed after a short break in %s until the device changes step",
    async state => {
      const { update, user, send } = renderSetup();
      update(true);
      update(true, state);
      expect(screen.getByTestId("route")).toHaveTextContent("/recover/protect-test");
      update(true, "readingState");
      update(true, "deviceSetup.waiting");
      await user.click(await screen.findByRole("button", { name: "Close Recover" }));
      update(false);
      expect(send.mock.calls).toEqual([[{ type: "PAUSE_POLLING" }], [{ type: "RESUME_POLLING" }]]);
      expect(screen.getByTestId("route")).toHaveTextContent(DEVICE_ONBOARDING_CONNECT_ROUTE);

      update(false, "deviceSetup.pin");
      update(false);
      update(true);
      expect(screen.getByRole("button", { name: "Close Recover" })).toBeVisible();
    },
  );

  it("keeps the same setup after an email link and returns with one close", async () => {
    const { update, user, send } = renderSetup();
    const host = screen.getByTestId("device-onboarding-flow-host");
    update(true);
    await user.click(screen.getByRole("button", { name: "Open email link" }));
    expect(screen.getByTestId("route")).toHaveTextContent("/recover/protect-test?step=2");
    expect(screen.getByTestId("device-onboarding-flow-host")).toBe(host);
    expect(send).not.toHaveBeenCalledWith({ type: "RESUME_POLLING" });
    expect(mockPoll).toHaveBeenLastCalledWith(
      expect.objectContaining({
        device: expect.objectContaining({ deviceId: "setup-id" }),
        stopPolling: false,
      }),
    );
    await user.click(screen.getByRole("button", { name: "Close Recover" }));
    expect(screen.getByTestId("route")).toHaveTextContent(DEVICE_ONBOARDING_CONNECT_ROUTE);
    expect(screen.getByTestId("device-onboarding-flow-host")).toBe(host);
  });

  it("opens Recover for the new Nano X even if only a Nano S was saved", () => {
    const { update } = renderSetup({ nanoSOnly: true });
    update(true);
    expect(screen.getByRole("button", { name: "Close Recover" })).toBeVisible();
  });

  it("returns when the device leaves the Recover step", () => {
    const { update, send } = renderSetup();
    mockPoll.mockReturnValue({ onboardingState: { currentOnboardingStep: OnboardingStep.Pin } });
    update(true);
    expect(screen.getByTestId("route")).toHaveTextContent(DEVICE_ONBOARDING_CONNECT_ROUTE);
    expect(send).toHaveBeenCalledWith({ type: "RESUME_POLLING" });
  });

  it("resumes setup if the step changes while it waits for the pause", () => {
    const { update, send } = renderSetup();
    update(true, "deviceSetup.pin");
    expect(mockPoll).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith({ type: "RESUME_POLLING" });
  });

  it.each([{ recover: false }, { services: false }, { applyExits: false }])(
    "does not pause or open Recover with %o",
    options => {
      const { send } = renderSetup(options);
      expect(send).not.toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
      expect(mockPoll).not.toHaveBeenCalled();
    },
  );
});
