import React, { useCallback, type ComponentType } from "react";
import { useNavigation } from "@react-navigation/native";
import type { LegacySettingsAddress, SettingsHomeSectionId } from "@features/flow-settings";
import { LegacySettingsGate } from "@features/flow-settings/native";
import { MyWalletHelpScreen } from "LLM/features/MyWallet/screens/Help";
import { ScreenName } from "~/const";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";

const renderStandalonePage = () => <MyWalletHelpScreen />;

/** The screen of a legacy Settings address: the legacy one, or the new section that replaces it. */
export function withNewSettings(
  LegacyScreen: ComponentType,
  address: LegacySettingsAddress,
): ComponentType {
  function LegacySettingsScreen() {
    const navigation = useNavigation<StackNavigatorNavigation<SettingsNavigatorStackParamList>>();
    const replaceBySection = useCallback(
      (section: SettingsHomeSectionId) =>
        navigation.replace(ScreenName.SettingsSection, { section }),
      [navigation],
    );

    return (
      <LegacySettingsGate
        address={address}
        legacySettings={<LegacyScreen />}
        onReplaceSection={replaceBySection}
        renderStandalonePage={renderStandalonePage}
      />
    );
  }
  return LegacySettingsScreen;
}
