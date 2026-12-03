import type { SettingId } from "./hiddenSettings";
import { getApolloHiddenSettings, type ApolloHiddenSettingsFlag } from "./apolloHiddenSettings";

/** The `newSettings` user and event property of the Settings tracking plan. */
export type NewSettingsTrackingValue = Readonly<{
  enabled: boolean;
  params: Readonly<{ hiddenSettings: readonly SettingId[] }>;
}>;

/** `hiddenSettings` lists the rows the flag params hide, whatever the device. */
export function getNewSettingsTrackingValue(
  flag?: ApolloHiddenSettingsFlag | null,
): NewSettingsTrackingValue {
  return {
    enabled: flag?.enabled ?? false,
    params: { hiddenSettings: getApolloHiddenSettings({ isApollo: false, flag }) },
  };
}
