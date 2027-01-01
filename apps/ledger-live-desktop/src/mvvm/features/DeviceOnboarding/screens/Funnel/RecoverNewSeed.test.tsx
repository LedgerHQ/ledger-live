import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { DeviceModelId as LedgerModelId } from "@ledgerhq/types-devices";
import { OnboardingStep as SetupStep, SeedPath } from "@features/platform-device-onboarding";
import { recoverNewSeedTestIds, syncOfferTestIds } from "@features/flow-device-onboarding/testing";
import { FEATURE_FLAGS_DEFAULTS } from "@shared/feature-flags";
import { AppLockGate } from "LLD/features/AppLock";
import { lock, unlock } from "~/renderer/actions/application";
import { addDevice, resetDevices } from "~/renderer/actions/devices";
import { RecoverRouteGuard } from "LLD/features/LargeScreenUpsell/RecoverTriggerModal/RecoverRouteGuard";
import { act, fireEvent, render, screen, withFlagOverrides } from "tests/testSetup";
import { t } from "~/renderer/i18n/init";
import { useDeepLinkHandler } from "~/renderer/hooks/useDeeplinking/useDeepLinkHandler";
import RecoverPlayer from "~/renderer/screens/recover/Player";
import { RecoverNewSeedRoutes } from "../../components/RecoverNewSeedRoutes";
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

function renderSetup({ newSeed = true, offerLedgerSync = false } = {}) {
  const send = jest.fn(() => true);
  const actorRef = { current: null };
  const device = { deviceId: "setup-id", modelId: LedgerModelId.nanoX, wired: true };
  const context = {
    deviceModelId: DeviceModelId.NANO_X,
    onboardedOnEntry: false,
    currentSetupStep: newSeed ? null : SetupStep.RecoverRestore,
    pollingPaused: false,
  };
  const run: DeviceOnboardingFunnelProps["run"] = {
    state: newSeed ? "done" : "deviceSetup.restoreRecover",
    context: context as DeviceOnboardingFunnelProps["run"]["context"],
    snapshot: {
      context: {
        ...context,
        seedPath: newSeed ? SeedPath.NewSeed : SeedPath.Recover,
        lastDeviceState: null,
      },
    } as DeviceOnboardingFunnelProps["run"]["snapshot"],
    liveDevice: device,
    device: { sessionId: "setup-session", modelId: "nanoX", wired: true, name: "Nano X" },
    status: "running",
    error: null,
    actorRef,
    send,
    connect: jest.fn(),
    abortFirmwareReconnect: jest.fn(),
  };
  const tree = (
    <>
      <CurrentRoute />
      <AppLockGate>
        <RecoverNewSeedRoutes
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
                      applyExits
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
        </RecoverNewSeedRoutes>
      </AppLockGate>
    </>
  );
  const upsell = FEATURE_FLAGS_DEFAULTS.largeScreenUpsell.params;
  if (!upsell) throw new Error("Missing large screen upsell settings");
  const view = render(tree, {
    initialRoute: DEVICE_ONBOARDING_CONNECT_ROUTE,
    initialState: {
      devices: { currentDevice: device, devices: [device] },
      ...withFlagOverrides({
        deviceOnboarding: { enabled: true, params: { recover: true, offerLedgerSync } },
        recoverDetailedDrawerOnboarding: { enabled: false },
        protectServicesDesktop: {
          enabled: true,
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
        devicesModelList: [LedgerModelId.nanoS],
      },
    },
  });
  return {
    send,
    store: view.store,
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
      { offerLedgerSync: true, disconnected: false, showSync: true },
      { offerLedgerSync: false, disconnected: false, showSync: false },
      { offerLedgerSync: true, disconnected: true, showSync: false },
    ])(
      "should resume after app unlock with $offerLedgerSync and disconnected=$disconnected",
      async ({ offerLedgerSync, disconnected, showSync }) => {
        const { store } = renderSetup({ offerLedgerSync });
        for (let i = 0; i < 3; i++) act(() => void jest.advanceTimersByTime(2200));
        fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));
        act(() => {
          store.dispatch(lock());
        });
        expect(screen.getByTestId("lockscreen-container")).toBeVisible();
        expect(screen.queryByTestId("device-onboarding-flow-host")).toBeNull();
        expect(screen.queryByRole("button", { name: "Close Recover" })).toBeNull();
        if (disconnected)
          act(() => {
            store.dispatch(resetDevices());
          });
        act(() => {
          store.dispatch(unlock());
        });
        expect(screen.queryByTestId("device-onboarding-flow-host")).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Open email link" }));
        fireEvent.click(screen.getByRole("button", { name: "Close Recover" }));
        expect(screen.getByTestId("route")).toHaveTextContent(DEVICE_ONBOARDING_CONNECT_ROUTE);
        if (showSync) {
          expect(await screen.findByTestId(syncOfferTestIds.screen)).toBeVisible();
          fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));
        }
        expect(await screen.findByText(t("deviceOnboarding.karaoke.success.ready"))).toBeVisible();
        expect(store.getState().settings.lastOnboardedDevice?.deviceId).toBe("setup-id");
      },
    );

    it("keeps Sync and success across locks after closing the offer directly", async () => {
      const { store } = renderSetup({ offerLedgerSync: true });
      for (let i = 0; i < 3; i++) act(() => void jest.advanceTimersByTime(2200));
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.close));
      expect(screen.getByTestId(syncOfferTestIds.screen)).toBeVisible();
      act(() => void store.dispatch(lock()));
      act(() => void store.dispatch(unlock()));
      expect(await screen.findByTestId(syncOfferTestIds.screen)).toBeVisible();

      fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));
      act(() => void store.dispatch(lock()));
      act(() => void store.dispatch(unlock()));
      expect(await screen.findByText(t("deviceOnboarding.karaoke.success.ready"))).toBeVisible();
      expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
    });

    it("skips Sync when a different Nano X is connected at unlock", async () => {
      const { store } = renderSetup({ offerLedgerSync: true });
      for (let i = 0; i < 3; i++) act(() => void jest.advanceTimersByTime(2200));
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.close));
      act(() => void store.dispatch(lock()));
      act(() => {
        store.dispatch(resetDevices());
        store.dispatch(
          addDevice({ deviceId: "other-id", modelId: LedgerModelId.nanoX, wired: true }),
        );
      });
      act(() => void store.dispatch(unlock()));
      expect(await screen.findByText(t("deviceOnboarding.karaoke.success.ready"))).toBeVisible();
      expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
      expect(store.getState().settings.lastOnboardedDevice?.deviceId).toBe("setup-id");
    });

    it.each([true, false])("keeps the return step when closed while locked: %s", async locked => {
      const { store } = renderSetup({ offerLedgerSync: true });
      for (let i = 0; i < 3; i++) act(() => void jest.advanceTimersByTime(2200));
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));
      if (locked) act(() => void store.dispatch(lock()));
      fireEvent.click(screen.getByRole("button", { name: "Portfolio link" }));
      expect(screen.getByTestId("route")).toHaveTextContent(DEVICE_ONBOARDING_CONNECT_ROUTE);
      if (!locked) act(() => void store.dispatch(lock()));
      expect(screen.getByTestId("lockscreen-container")).toBeVisible();
      act(() => void store.dispatch(unlock()));
      expect(await screen.findByTestId(syncOfferTestIds.screen)).toBeVisible();

      fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));
      act(() => void store.dispatch(lock()));
      act(() => void store.dispatch(unlock()));
      expect(await screen.findByText(t("deviceOnboarding.karaoke.success.ready"))).toBeVisible();
      expect(screen.queryByTestId(syncOfferTestIds.screen)).toBeNull();
    });

    it.each([
      { close: "Close Recover", offerLedgerSync: true },
      { close: "Post-onboarding link", offerLedgerSync: true },
      { close: "Portfolio link", offerLedgerSync: true },
      { close: "Home link", offerLedgerSync: false },
    ])("resumes the same setup with $close", ({ close, offerLedgerSync }) => {
      const { send, store } = renderSetup({ offerLedgerSync });
      const host = screen.getByTestId("device-onboarding-flow-host");
      for (let i = 0; i < 3; i++) act(() => void jest.advanceTimersByTime(2200));
      fireEvent.click(screen.getByTestId(recoverNewSeedTestIds.protect));
      expect(screen.getByRole("region", { name: "Ledger Recover" })).toHaveFocus();
      expect(host.closest("[inert]")).not.toBeNull();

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
      expect(host.closest("[inert]")).toBeNull();
      expect(send).not.toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
      const nextScreen = offerLedgerSync
        ? screen.getByTestId(syncOfferTestIds.screen)
        : screen.getByText(t("deviceOnboarding.karaoke.success.ready"));
      expect(nextScreen).toBeVisible();
    });
  });

  it("should keep setup active when the device requests a Recover restore", () => {
    const { send } = renderSetup({ newSeed: false });
    expect(send).not.toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
    expect(screen.getByTestId("route")).toHaveTextContent(DEVICE_ONBOARDING_CONNECT_ROUTE);
    expect(mockPoll).not.toHaveBeenCalled();
  });
});
