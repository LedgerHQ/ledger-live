import type { UserId } from "@domain/entity-client-identity";
import type { SettingsPort, UpdateOf } from "@features/flow-settings";

/** What the Debug section reads from the app: the user id, and the two debug toggles. */
export type SettingsDebugValues = Readonly<{
  userId: UserId;
  /** Whether the analytics console overlay is shown. */
  analyticsConsole: boolean;
  /** Whether the floating theme switcher is shown. */
  themeToggle: boolean;
}>;

/** The debug toggles the section can change. The user id is read only. */
export type SettingsDebugUpdate = UpdateOf<Omit<SettingsDebugValues, "userId">>;

/** The port the app provides to the Debug section. */
export type SettingsDebugPort = SettingsPort<SettingsDebugValues, SettingsDebugUpdate>;
