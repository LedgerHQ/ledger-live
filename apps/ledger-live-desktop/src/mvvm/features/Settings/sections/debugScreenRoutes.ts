import { toDebugPath, type DebugScreenId } from "@features/flow-settings-debug";
import { setDrawer } from "~/renderer/drawers/Provider";
import type { ModalData } from "~/renderer/modals/types";
import { StyledOnboardingAppInstallDebugScreen } from "~/renderer/screens/settings/sections/Developer/OnboardingAppInstallDebug";
import { isDesktopDebugPage, type DesktopDebugPageId } from "./debugPages";

type DatalessModalName = {
  [Name in keyof ModalData]: undefined extends ModalData[Name] ? Name : never;
}[keyof ModalData];

export const DESKTOP_DEBUG_SCREEN_MODALS = {
  contentCards: "MODAL_BRAZE_TOOLS",
} as const satisfies Partial<
  Record<Exclude<DebugScreenId<"desktop">, DesktopDebugPageId>, DatalessModalName>
>;

type DesktopDebugModalScreen = keyof typeof DESKTOP_DEBUG_SCREEN_MODALS;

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
    Exclude<DebugScreenId<"desktop">, DesktopDebugPageId | DesktopDebugModalScreen>,
    () => void
  >
>;

type DesktopDebugDrawerScreen = keyof typeof DESKTOP_DEBUG_SCREEN_DRAWERS;

/** The tools that leave the Debug section; every other desktop tool is one of its pages or modals. */
export const DESKTOP_DEBUG_SCREEN_ROUTES = {
  devTools: "/devtools",
  featureFlags: "/devtools?tool=feature-flags",
  appToggles: "/devtools?tool=app-toggles",
  env: "/devtools?tool=env",
  coinConfig: "/devtools?tool=coin-config",
  moreConfiguration: "/settings/developer",
} as const satisfies Record<
  Exclude<
    DebugScreenId<"desktop">,
    DesktopDebugPageId | DesktopDebugModalScreen | DesktopDebugDrawerScreen
  >,
  string
>;

export function getDesktopDebugModal(screen: DebugScreenId): DatalessModalName | undefined {
  const modals: Partial<Record<DebugScreenId, DatalessModalName>> = DESKTOP_DEBUG_SCREEN_MODALS;
  return modals[screen];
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
