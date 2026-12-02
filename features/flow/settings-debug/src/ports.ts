import type { UserId } from "@domain/entity-client-identity";
import type { SettingsPort, UpdateOf } from "@features/flow-settings";
import type { DebugResolvedDestination } from "./logic/resolveDestination";

/** The Recover deeplinks environment the app's Recover feature flag points to. */
export type RecoverDeeplinksEnvironment = Readonly<{
  id: string | undefined;
  isProd: boolean;
}>;

/** What the Debug section reads from the app: the user id, and the debug toggles. */
export type SettingsDebugValues = Readonly<{
  userId: UserId;
  /** Whether the analytics console overlay is shown. */
  analyticsConsole: boolean;
  /** Whether the floating theme switcher is shown. */
  themeToggle: boolean;
  /** Undefined when the app has no Recover feature flag: the row is hidden. */
  recoverDeeplinks: RecoverDeeplinksEnvironment | undefined;
}>;

/** The debug toggles the section can change. The user id is read only. */
export type SettingsDebugUpdate = UpdateOf<{
  analyticsConsole: boolean;
  themeToggle: boolean;
  recoverDeeplinks: boolean;
}>;

/** The port the app provides to the Debug section. */
export type SettingsDebugPort = SettingsPort<SettingsDebugValues, SettingsDebugUpdate>;

/** The app opens a destination its own way: a route on mobile, an address on desktop. */
export type DebugNavigationPort = Readonly<{
  open: (destination: DebugResolvedDestination) => void;
}>;

export type DebugPort = Readonly<{
  navigation: DebugNavigationPort;
  settings: SettingsDebugPort;
}>;
