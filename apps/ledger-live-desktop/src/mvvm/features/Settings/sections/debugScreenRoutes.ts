import { toDebugPath, type DebugScreenId } from "@features/flow-settings-debug";
import { setDrawer } from "~/renderer/drawers/Provider";
import { StyledOnboardingAppInstallDebugScreen } from "~/renderer/screens/settings/sections/Developer/OnboardingAppInstallDebug";
import { isDesktopDebugPage, type DesktopDebugPageId } from "./debugPages";

/** The tools that open a dialog over the Debug section, by the id of the dialog. */
export const DESKTOP_DEBUG_SCREEN_DIALOGS = {
  contentCards: "brazeTools",
} as const satisfies Partial<Record<Exclude<DebugScreenId<"desktop">, DesktopDebugPageId>, string>>;

type DesktopDebugDialogScreen = keyof typeof DESKTOP_DEBUG_SCREEN_DIALOGS;

export type DesktopDebugDialogId = (typeof DESKTOP_DEBUG_SCREEN_DIALOGS)[DesktopDebugDialogScreen];

function openOnboardingAppInstallDebug() {
  setDrawer(
    StyledOnboardingAppInstallDebugScreen,
    {},
    { style: { maxWidth: "640px" }, forceDisableFocusTrap: true },
  );
}

/** The tools that open a drawer over the Debug section. */
export const DESKTOP_DEBUG_SCREEN_DRAWERS = {
  installSetOfApps: openOnboardingAppInstallDebug,
} as const satisfies Partial<
  Record<
    Exclude<DebugScreenId<"desktop">, DesktopDebugPageId | DesktopDebugDialogScreen>,
    () => void
  >
>;

type DesktopDebugDrawerScreen = keyof typeof DESKTOP_DEBUG_SCREEN_DRAWERS;

export const DESKTOP_DEVTOOLS_ADDRESS = "devTools";
const DEVTOOLS_ROUTE = `/settings/${toDebugPath({ kind: "hub" })}/${DESKTOP_DEVTOOLS_ADDRESS}`;

/** The tools opened by address: DevTools inside the Debug section, and the legacy Developer page. */
export const DESKTOP_DEBUG_SCREEN_ROUTES = {
  devTools: DEVTOOLS_ROUTE,
  featureFlags: `${DEVTOOLS_ROUTE}?tool=feature-flags`,
  appToggles: `${DEVTOOLS_ROUTE}?tool=app-toggles`,
  env: `${DEVTOOLS_ROUTE}?tool=env`,
  coinConfig: `${DEVTOOLS_ROUTE}?tool=coin-config`,
  moreConfiguration: "/settings/developer",
} as const satisfies Record<
  Exclude<
    DebugScreenId<"desktop">,
    DesktopDebugPageId | DesktopDebugDialogScreen | DesktopDebugDrawerScreen
  >,
  string
>;

export function getDesktopDebugDialog(screen: DebugScreenId): DesktopDebugDialogId | undefined {
  const dialogs: Partial<Record<DebugScreenId, DesktopDebugDialogId>> =
    DESKTOP_DEBUG_SCREEN_DIALOGS;
  return dialogs[screen];
}

export function getDesktopDebugDrawer(screen: DebugScreenId): (() => void) | undefined {
  const drawers: Partial<Record<DebugScreenId, () => void>> = DESKTOP_DEBUG_SCREEN_DRAWERS;
  return drawers[screen];
}

export function getDesktopDebugRoute(screen: DebugScreenId): string | undefined {
  if (isDesktopDebugPage(screen)) return `/settings/${toDebugPath({ kind: "hub" })}/${screen}`;
  const routes: Partial<Record<DebugScreenId, string>> = DESKTOP_DEBUG_SCREEN_ROUTES;
  return routes[screen];
}
