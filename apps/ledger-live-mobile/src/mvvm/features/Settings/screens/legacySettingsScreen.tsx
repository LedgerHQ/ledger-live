import React, { useCallback, type ComponentType } from "react";
import {
  toNewSettingsDestination,
  useSettingsLabels,
  type LegacySettingsAddress,
  type SettingsHomeSectionId,
} from "@features/flow-settings";
import { LegacySettingsGate } from "@features/flow-settings/native";
import { useTranslation } from "~/context/Locale";
import { MyWalletHelpScreen } from "LLM/features/MyWallet/screens/Help";
import { SettingsSectionContent } from "./SettingsSectionScreen";

const renderSection = (section: SettingsHomeSectionId) => (
  <SettingsSectionContent section={section} />
);

const renderStandalonePage = () => <MyWalletHelpScreen />;

/** The screen of a legacy Settings address: the legacy one, or what it leads to in the new Settings. */
export function withNewSettings(
  LegacyScreen: ComponentType,
  address: LegacySettingsAddress,
): ComponentType {
  function LegacySettingsScreen() {
    return (
      <LegacySettingsGate
        address={address}
        legacySettings={<LegacyScreen />}
        renderSection={renderSection}
        renderStandalonePage={renderStandalonePage}
      />
    );
  }
  return LegacySettingsScreen;
}

/** The header title of what a legacy Settings address leads to in the new Settings. */
export function useNewSettingsTitle(): (address: LegacySettingsAddress) => string {
  const { t } = useTranslation();
  const { sections } = useSettingsLabels();
  return useCallback(
    (address: LegacySettingsAddress) => {
      const destination = toNewSettingsDestination(address);
      return destination?.type === "section"
        ? sections[destination.section]
        : t("myWallet.help.title");
    },
    [sections, t],
  );
}
