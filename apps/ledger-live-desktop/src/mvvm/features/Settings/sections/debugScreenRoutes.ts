import { toDebugPath, type DebugScreenId } from "@features/flow-settings-debug";
import type { ModalData } from "~/renderer/modals/types";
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

/** The tools that leave the Debug section; every other desktop tool is one of its pages or modals. */
export const DESKTOP_DEBUG_SCREEN_ROUTES = {
  devTools: "/devtools",
  featureFlags: "/devtools?tool=feature-flags",
  env: "/devtools?tool=env",
  coinConfig: "/devtools?tool=coin-config",
  customLockScreen: "/settings/developer/custom-lock-screen-qa",
  osUpdates: "/settings/developer/os-updates-qa",
  moreConfiguration: "/settings/developer",
  mockAccounts: "/settings/developer/mock-accounts-qa",
} as const satisfies Record<
  Exclude<DebugScreenId<"desktop">, DesktopDebugPageId | DesktopDebugModalScreen>,
  string
>;

export function getDesktopDebugModal(screen: DebugScreenId): DatalessModalName | undefined {
  const modals: Partial<Record<DebugScreenId, DatalessModalName>> = DESKTOP_DEBUG_SCREEN_MODALS;
  return modals[screen];
}

export function getDesktopDebugRoute(screen: DebugScreenId): string | undefined {
  if (isDesktopDebugPage(screen)) return `/settings/${toDebugPath({ kind: "hub" })}/${screen}`;
  const routes: Partial<Record<DebugScreenId, string>> = DESKTOP_DEBUG_SCREEN_ROUTES;
  return routes[screen];
}
