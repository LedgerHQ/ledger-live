import { DESKTOP_DEBUG_SCREEN_ROUTES, getDesktopDebugRoute } from "./debugScreenRoutes";

describe("the desktop Debug screen routes", () => {
  it("send the tools that leave the Debug section to their page", () => {
    expect(DESKTOP_DEBUG_SCREEN_ROUTES).toEqual({
      devTools: "/devtools",
      featureFlags: "/devtools?tool=feature-flags",
      env: "/devtools?tool=env",
      coinConfig: "/devtools?tool=coin-config",
      customLockScreen: "/settings/developer/custom-lock-screen-qa",
      moreConfiguration: "/settings/developer",
      mockAccounts: "/settings/developer/mock-accounts-qa",
    });
  });

  it("have no route for a tool that only exists on mobile", () => {
    expect(getDesktopDebugRoute("logs")).toBeUndefined();
  });
});
