import React from "react";
import {
  getNewSettingsSection,
  type LegacySettingsAddress,
  type SettingsHomeSectionId,
} from "@features/flow-settings";
import { ScreenName } from "~/const";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { SettingsSectionContent } from "./SettingsSectionScreen";

const LEGACY_ADDRESS_OF_SCREEN = {
  [ScreenName.GeneralSettings]: "general",
  [ScreenName.AccountsSettings]: "accounts",
  [ScreenName.AboutSettings]: "about",
  [ScreenName.NotificationsSettings]: "notifications",
} as const satisfies Readonly<Record<string, LegacySettingsAddress>>;

export type LegacySettingsScreenName = keyof typeof LEGACY_ADDRESS_OF_SCREEN;

type LegacySettingsRouteScreenProps = StackNavigatorProps<
  SettingsNavigatorStackParamList,
  LegacySettingsScreenName
>;

export function getNewSettingsSectionOfScreen(
  screenName: LegacySettingsScreenName,
): SettingsHomeSectionId {
  return getNewSettingsSection(LEGACY_ADDRESS_OF_SCREEN[screenName]);
}

/**
 * Shows the new section behind a legacy Settings screen, so its deeplinks and links land on the
 * new Settings.
 */
export function LegacySettingsRouteScreen({ route }: LegacySettingsRouteScreenProps) {
  return <SettingsSectionContent section={getNewSettingsSectionOfScreen(route.name)} />;
}
