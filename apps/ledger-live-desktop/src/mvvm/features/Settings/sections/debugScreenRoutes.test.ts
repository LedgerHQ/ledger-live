import { DESKTOP_DEBUG_SCREEN_ROUTES, getDesktopDebugRoute } from "./debugScreenRoutes";

describe("the desktop Debug screen routes", () => {
  it("send the tools that leave the Debug section to their page", () => {
    expect(DESKTOP_DEBUG_SCREEN_ROUTES).toEqual({
      devTools: "/devtools",
      featureFlags: "/devtools?tool=feature-flags",
      env: "/devtools?tool=env",
      coinConfig: "/devtools?tool=coin-config",
      customLockScreen: "/settings/developer/custom-lock-screen-qa",
      postOnboarding: "/settings/developer/post-onboarding-qa",
      moreConfiguration: "/settings/developer",
      mockAccounts: "/settings/developer/mock-accounts-qa",
    });
    expect(getDesktopDebugRoute("devTools")).toBe("/devtools");
  });

  it.each(["lottie", "deviceIntentExecutor", "largeScreenUpsell", "analyticsConsentQa"] as const)(
    "send %s to its page in the Debug section",
    tool => {
      expect(getDesktopDebugRoute(tool)).toBe(`/settings/debug/${tool}`);
    },
  );

  it("have no route for a tool that only exists on mobile", () => {
    expect(getDesktopDebugRoute("logs")).toBeUndefined();
  });
});
