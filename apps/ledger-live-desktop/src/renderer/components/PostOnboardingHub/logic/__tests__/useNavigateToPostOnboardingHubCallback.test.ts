/**
 * @jest-environment jsdom
 */
import React from "react";
import { PostOnboardingProvider } from "@ledgerhq/live-common/postOnboarding/PostOnboardingProvider";
import { FEATURE_FLAGS_DEFAULTS } from "@shared/feature-flags";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import { LedgerRecoverSubscriptionStateEnum } from "~/types/recoverSubscriptionState";
import { useNavigateToPostOnboardingHubCallback } from "../useNavigateToPostOnboardingHubCallback";

const mockNavigate = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

const PROTECT_ID = "protect-prod";
const RECOVER_UPSELL_URI =
  "ledgerlive://recover/protect-prod?redirectTo=upsell&source=lld-onboarding-24";
const RECOVER_LANDING_PATH = `/recover/${PROTECT_ID}?redirectTo=upsell&source=lld-post-onboarding-banner`;

const protectDesktopDefaultParams = FEATURE_FLAGS_DEFAULTS.protectServicesDesktop.params!;

function featureFlagsWithRecover() {
  return withFlagOverrides({
    onboardingWidget: { enabled: true },
    protectServicesDesktop: {
      enabled: true,
      params: {
        ...protectDesktopDefaultParams,
        protectId: PROTECT_ID,
        availableOnDesktop: true,
        onboardingCompleted: {
          ...protectDesktopDefaultParams.onboardingCompleted,
          upsellURI: RECOVER_UPSELL_URI,
        },
      },
    },
  });
}

function featureFlagsWithWallet40WithoutRecover() {
  return withFlagOverrides({
    onboardingWidget: { enabled: true },
    protectServicesDesktop: { enabled: false },
  });
}

function postOnboardingState(deviceModelId = DeviceModelId.nanoX) {
  return {
    deviceModelId,
    walletEntryPointDismissed: false,
    entryPointFirstDisplayedDate: null,
    walletEntryPointEligibleForPortfolio: null,
    actionsToComplete: [PostOnboardingActionId.syncAccounts],
    actionsCompleted: { [PostOnboardingActionId.syncAccounts]: false },
    lastActionCompleted: null,
    postOnboardingInProgress: true,
  };
}

type NavigateHookInitialState = NonNullable<Parameters<typeof renderHook>[1]>["initialState"];

function renderNavigateHook(initialState: NavigateHookInitialState = {}) {
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(
      PostOnboardingProvider,
      {
        navigateToPostOnboardingHub: jest.fn(),
        getPostOnboardingActionsForDevice: () => [],
        getPostOnboardingAction: () => undefined,
      },
      children,
    );

  return renderHook(() => useNavigateToPostOnboardingHubCallback(), {
    wrapper: Wrapper,
    initialState,
  });
}

describe("useNavigateToPostOnboardingHubCallback", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should navigate to recover landing and open finish dialog when Wallet40 and recover apply", () => {
    const { result, store } = renderNavigateHook({
      ...featureFlagsWithRecover(),
      postOnboarding: postOnboardingState(),
      settings: { hasBeenRedirectedToPostOnboarding: false, hasBeenUpsoldRecover: false },
    });

    act(() => {
      result.current();
    });

    expect(mockNavigate).toHaveBeenCalledWith(RECOVER_LANDING_PATH, { replace: true });
    expect(store.getState().dialogs.FINISH_POST_ONBOARDING).toBe(true);
    expect(mockNavigate).not.toHaveBeenCalledWith("/");
    expect(mockNavigate).not.toHaveBeenCalledWith("/post-onboarding");
  });

  it("should navigate to portfolio and open finish dialog when Wallet40 is enabled without recover", () => {
    const { result, store } = renderNavigateHook({
      ...featureFlagsWithWallet40WithoutRecover(),
      postOnboarding: postOnboardingState(),
      settings: { hasBeenRedirectedToPostOnboarding: false },
    });

    act(() => {
      result.current();
    });

    expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true });
    expect(store.getState().dialogs.FINISH_POST_ONBOARDING).toBe(true);
    expect(mockNavigate).not.toHaveBeenCalledWith(RECOVER_LANDING_PATH, expect.anything());
  });

  it("should open finish dialog on manual entry even when already redirected with Wallet40 enabled", () => {
    const { result, store } = renderNavigateHook({
      ...featureFlagsWithRecover(),
      postOnboarding: postOnboardingState(),
      settings: { hasBeenRedirectedToPostOnboarding: true, hasBeenUpsoldRecover: false },
      dialogs: { FINISH_POST_ONBOARDING: false },
    });

    act(() => {
      result.current();
    });

    expect(mockNavigate).toHaveBeenCalledWith(RECOVER_LANDING_PATH, { replace: true });
    expect(store.getState().dialogs.FINISH_POST_ONBOARDING).toBe(true);
  });

  it("should open finish dialog on every manual entry, also after the automatic redirect", () => {
    const { result, store } = renderNavigateHook({
      ...featureFlagsWithWallet40WithoutRecover(),
      postOnboarding: postOnboardingState(),
      settings: { hasBeenRedirectedToPostOnboarding: false },
    });

    act(() => {
      result.current(false, { isAutomaticRedirect: true });
    });

    expect(store.getState().dialogs.FINISH_POST_ONBOARDING).not.toBe(true);
    expect(store.getState().settings.hasBeenRedirectedToPostOnboarding).toBe(true);

    act(() => {
      result.current();
    });

    expect(mockNavigate).toHaveBeenLastCalledWith("/", { replace: true });
    expect(store.getState().dialogs.FINISH_POST_ONBOARDING).toBe(true);
  });

  it("should use resetNavigationStack for recover landing navigation", () => {
    const { result } = renderNavigateHook({
      ...featureFlagsWithRecover(),
      postOnboarding: postOnboardingState(),
      settings: { hasBeenRedirectedToPostOnboarding: false, hasBeenUpsoldRecover: false },
    });

    act(() => {
      result.current(false);
    });

    expect(mockNavigate).toHaveBeenCalledWith(RECOVER_LANDING_PATH, { replace: false });
  });

  it("should offer the recover landing on manual entry to eligible users without a subscription", () => {
    const { result, store } = renderNavigateHook({
      ...featureFlagsWithRecover(),
      postOnboarding: postOnboardingState(),
      settings: { hasBeenRedirectedToPostOnboarding: true, hasBeenUpsoldRecover: false },
      recoverState: {
        protectIdState: {
          [PROTECT_ID]: {
            subscriptionState: LedgerRecoverSubscriptionStateEnum.NO_SUBSCRIPTION,
            displayBanner: true,
          },
        },
      },
    });

    act(() => {
      result.current();
    });

    expect(mockNavigate).toHaveBeenCalledWith(RECOVER_LANDING_PATH, { replace: true });
    expect(store.getState().dialogs.FINISH_POST_ONBOARDING).toBe(true);
  });

  it("should navigate to portfolio and open finish dialog when recover was already upsold", () => {
    const { result, store } = renderNavigateHook({
      ...featureFlagsWithRecover(),
      postOnboarding: postOnboardingState(),
      settings: { hasBeenRedirectedToPostOnboarding: false, hasBeenUpsoldRecover: true },
    });

    act(() => {
      result.current();
    });

    expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true });
    expect(store.getState().dialogs.FINISH_POST_ONBOARDING).toBe(true);
    expect(mockNavigate).not.toHaveBeenCalledWith(RECOVER_LANDING_PATH, expect.anything());
  });

  describe("automatic redirect after device setup", () => {
    it("should only navigate to portfolio, without opening the finish dialog, when Wallet40 is enabled", () => {
      const { result, store } = renderNavigateHook({
        ...featureFlagsWithWallet40WithoutRecover(),
        postOnboarding: postOnboardingState(),
        settings: { hasBeenRedirectedToPostOnboarding: false },
      });

      act(() => {
        result.current(false, { isAutomaticRedirect: true });
      });

      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true });
      expect(store.getState().dialogs.FINISH_POST_ONBOARDING).not.toBe(true);
    });

    it("should keep the recover landing when recover applies, without opening the finish dialog", () => {
      const { result, store } = renderNavigateHook({
        ...featureFlagsWithRecover(),
        postOnboarding: postOnboardingState(),
        settings: { hasBeenRedirectedToPostOnboarding: false, hasBeenUpsoldRecover: false },
      });

      act(() => {
        result.current(undefined, { isAutomaticRedirect: true });
      });

      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith(RECOVER_LANDING_PATH, { replace: true });
      expect(store.getState().dialogs.FINISH_POST_ONBOARDING).not.toBe(true);
      expect(store.getState().settings.hasBeenRedirectedToPostOnboarding).toBe(true);
    });

    it("should navigate to portfolio when recover was already upsold", () => {
      const { result, store } = renderNavigateHook({
        ...featureFlagsWithRecover(),
        postOnboarding: postOnboardingState(),
        settings: { hasBeenRedirectedToPostOnboarding: false, hasBeenUpsoldRecover: true },
      });

      act(() => {
        result.current(undefined, { isAutomaticRedirect: true });
      });

      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith("/", { replace: true });
      expect(store.getState().dialogs.FINISH_POST_ONBOARDING).not.toBe(true);
    });

    it("should mark the post onboarding as redirected so it is not started again", () => {
      const { result, store } = renderNavigateHook({
        ...featureFlagsWithWallet40WithoutRecover(),
        postOnboarding: postOnboardingState(),
        settings: { hasBeenRedirectedToPostOnboarding: false },
      });

      act(() => {
        result.current(false, { isAutomaticRedirect: true });
      });

      expect(store.getState().settings.hasBeenRedirectedToPostOnboarding).toBe(true);
    });

    it("should keep navigating to the post-onboarding hub when finish widget is disabled", () => {
      const { result, store } = renderNavigateHook({
        ...withFlagOverrides({
          onboardingWidget: { enabled: false },
          protectServicesDesktop: { enabled: true },
        }),
        postOnboarding: postOnboardingState(),
        settings: { hasBeenRedirectedToPostOnboarding: false },
      });

      act(() => {
        result.current(false, { isAutomaticRedirect: true });
      });

      expect(mockNavigate).toHaveBeenCalledWith("/post-onboarding", { replace: false });
      expect(store.getState().settings.hasBeenRedirectedToPostOnboarding).toBe(false);
    });
  });

  it("should navigate to post-onboarding hub when finish widget is disabled", () => {
    const { result, store } = renderNavigateHook({
      ...withFlagOverrides({
        onboardingWidget: { enabled: false },
        protectServicesDesktop: { enabled: true },
      }),
      postOnboarding: postOnboardingState(),
    });

    act(() => {
      result.current();
    });

    expect(mockNavigate).toHaveBeenCalledWith("/post-onboarding", { replace: false });
    expect(store.getState().dialogs.FINISH_POST_ONBOARDING).not.toBe(true);
  });

  it("should replace history when navigating to post-onboarding hub with resetNavigationStack", () => {
    const { result } = renderNavigateHook({
      ...withFlagOverrides({ onboardingWidget: { enabled: false } }),
      postOnboarding: postOnboardingState(),
    });

    act(() => {
      result.current(true);
    });

    expect(mockNavigate).toHaveBeenCalledWith("/post-onboarding", { replace: true });
    expect(mockNavigate).not.toHaveBeenCalledWith("/");
  });
});
