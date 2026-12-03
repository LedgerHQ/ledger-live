import type { SettingsRowProps } from "@features/flow-settings";
import type { SettingsDeveloperPort } from "./ports";

export type SettingsDeveloperRowId =
  | "developerMode"
  | "allowDebugApps"
  | "allowExperimentalApps"
  | "mockAppUpdate"
  | "catalogProvider"
  | "enablePlatformDevTools"
  | "addLocalApp"
  | `localApp-${string}`
  | "calReference"
  | "exchangeDevMode"
  | "exchangeProviderInfo"
  | "exchangeTestPartnerMode";

export type SettingsDeveloperRowViewProps = Readonly<
  SettingsRowProps & { id: SettingsDeveloperRowId }
>;

export type SettingsDeveloperViewProps = Readonly<{
  rows: readonly SettingsDeveloperRowViewProps[];
  testID?: string;
}>;

export type SettingsDeveloperProps = Readonly<{
  port: SettingsDeveloperPort;
  testID?: string;
}>;
