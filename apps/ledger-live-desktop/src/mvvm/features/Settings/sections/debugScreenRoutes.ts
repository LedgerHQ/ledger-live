import { toDebugPath, type DebugScreenId } from "@features/flow-settings-debug";
import { isDesktopDebugPage, type DesktopDebugPageId } from "./debugPages";

/** The tools that leave the Debug section; every other desktop tool is one of its pages. */
export const DESKTOP_DEBUG_SCREEN_ROUTES = {
  devTools: "/devtools",
  featureFlags: "/devtools?tool=feature-flags",
  env: "/devtools?tool=env",
  coinConfig: "/devtools?tool=coin-config",
  customLockScreen: "/settings/developer/custom-lock-screen-qa",
  postOnboarding: "/settings/developer/post-onboarding-qa",
  moreConfiguration: "/settings/developer",
  mockAccounts: "/settings/developer/mock-accounts-qa",
} as const satisfies Record<Exclude<DebugScreenId<"desktop">, DesktopDebugPageId>, string>;

export function getDesktopDebugRoute(screen: DebugScreenId): string | undefined {
  if (isDesktopDebugPage(screen)) return `/settings/${toDebugPath({ kind: "hub" })}/${screen}`;
  const routes: Partial<Record<DebugScreenId, string>> = DESKTOP_DEBUG_SCREEN_ROUTES;
  return routes[screen];
}
