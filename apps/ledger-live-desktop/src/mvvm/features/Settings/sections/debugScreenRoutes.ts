import type { DebugScreenId } from "@features/flow-settings-debug";

export const DESKTOP_DEBUG_SCREEN_ROUTES = {
  devTools: "/devtools",
  featureFlags: "/devtools?tool=feature-flags",
  env: "/devtools?tool=env",
  coinConfig: "/devtools?tool=coin-config",
  lottie: "/settings/debug/lottie",
  deviceIntentExecutor: "/settings/debug/deviceIntentExecutor",
  largeScreenUpsell: "/settings/debug/largeScreenUpsell",
  customLockScreen: "/settings/developer/custom-lock-screen-qa",
  postOnboarding: "/settings/developer/post-onboarding-qa",
  analyticsConsentQa: "/settings/debug/analyticsConsentQa",
  moreConfiguration: "/settings/developer",
  mockAccounts: "/settings/developer/mock-accounts-qa",
} as const satisfies Record<DebugScreenId<"desktop">, string>;

export function getDesktopDebugRoute(screen: DebugScreenId): string | undefined {
  const routes: Partial<Record<DebugScreenId, string>> = DESKTOP_DEBUG_SCREEN_ROUTES;
  return routes[screen];
}
