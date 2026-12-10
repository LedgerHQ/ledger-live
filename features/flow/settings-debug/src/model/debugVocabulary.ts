export const DEBUG_PLATFORMS = ["mobile", "desktop"] as const;

export type DebugPlatform = (typeof DEBUG_PLATFORMS)[number];

export type DebugTag =
  | "device"
  | "network"
  | "qa"
  | "destructive"
  | "storage"
  | "ui"
  | "tester"
  | "assets"
  | "graphics";

export type DebugToolOrder = "catalog" | "alphabetical";

export type SettingsDebugRowId =
  | "userId"
  | "jsEngine"
  | "resetOnboardingState"
  | "skipOnboarding"
  | "analyticsConsole"
  | "themeToggle"
  | "recoverDeeplinks"
  | "restoreSettings"
  | "forgetDevices"
  | "mockServerTransport"
  | "jsThreadMonitor"
  | "hideExperimentalHeader"
  | "extendedAccountSearch"
  | "forceProvider"
  | "eip1559MinimumFeesGate"
  | "eip1559PriorityFeeLowerGate"
  | "eip1559BaseFeeMultiplier"
  | "networkLogs";

export const DEBUG_MENU_LAYOUTS = ["grid", "list"] as const;

export type DebugMenuLayout = (typeof DEBUG_MENU_LAYOUTS)[number];

export const DEFAULT_DEBUG_MENU_LAYOUT: DebugMenuLayout = "list";

export function isDebugMenuLayout(value: unknown): value is DebugMenuLayout {
  const layouts: readonly unknown[] = DEBUG_MENU_LAYOUTS;
  return layouts.includes(value);
}
