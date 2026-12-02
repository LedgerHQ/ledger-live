import { DESKTOP_DEBUG_SCREEN_ROUTES, getDesktopDebugRoute } from "./debugScreenRoutes";

describe("the desktop Debug screen routes", () => {
  it("send each shared tool to its page", () => {
    expect(DESKTOP_DEBUG_SCREEN_ROUTES).toEqual({
      devTools: "/devtools",
      featureFlags: "/devtools?tool=feature-flags",
      env: "/devtools?tool=env",
      coinConfig: "/devtools?tool=coin-config",
      deviceIntentExecutor: "/settings/developer/device-intent-executor-qa",
      largeScreenUpsell: "/settings/developer/large-screen-upsell-qa",
      customLockScreen: "/settings/developer/custom-lock-screen-qa",
      postOnboarding: "/settings/developer/post-onboarding-qa",
      analyticsConsentQa: "/settings/developer/analytics-consent-opt-in-qa",
      moreConfiguration: "/settings/developer",
      mockAccounts: "/settings/developer/mock-accounts-qa",
    });
  });

  it("have no route for a tool that only exists on mobile", () => {
    expect(getDesktopDebugRoute("logs")).toBeUndefined();
  });
});
