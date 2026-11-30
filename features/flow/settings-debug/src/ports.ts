import type { UserId } from "@domain/entity-client-identity";
import type { SettingsPort } from "@features/flow-settings";

/** What the Debug section reads from the app: the user id, copied when the row is selected. */
export type SettingsDebugValues = Readonly<{
  userId: UserId;
}>;

/** The port the app provides to the Debug section. It has no change to make. */
export type SettingsDebugPort = SettingsPort<SettingsDebugValues, never>;
