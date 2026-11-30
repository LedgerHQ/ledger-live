import type { SettingsRowProps } from "@features/flow-settings";
import type { SettingsDebugPort } from "./ports";

export type SettingsDebugRowId = "userId";

export type SettingsDebugRowViewProps = Readonly<SettingsRowProps & { id: SettingsDebugRowId }>;

export type SettingsDebugViewProps = Readonly<{
  rows: readonly SettingsDebugRowViewProps[];
  testID?: string;
}>;

export type SettingsDebugProps = Readonly<{
  port: SettingsDebugPort;
  testID?: string;
}>;
