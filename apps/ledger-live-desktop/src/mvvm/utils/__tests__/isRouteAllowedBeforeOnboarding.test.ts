import { isRouteAllowedBeforeOnboarding } from "LLD/utils/isRouteAllowedBeforeOnboarding";

describe("isRouteAllowedBeforeOnboarding", () => {
  it.each([
    "/onboarding/select-device",
    "/onboarding/firmware-recovery",
    "/recover/ledger",
    "/settings",
  ])("lets %s through", pathname => {
    expect(isRouteAllowedBeforeOnboarding(pathname)).toBe(true);
  });

  it.each(["/", "/manager", "/accounts"])("redirects %s to onboarding", pathname => {
    expect(isRouteAllowedBeforeOnboarding(pathname)).toBe(false);
  });
});
