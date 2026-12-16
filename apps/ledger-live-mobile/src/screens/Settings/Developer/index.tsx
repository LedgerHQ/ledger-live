import { TrackScreen } from "@shared/analytics-react";
import { isEnvDefault } from "@shared/env";
import React from "react";
import { ScrollView } from "react-native";
import { useTranslation } from "~/context/Locale";
import SettingsRow from "~/components/SettingsRow";
import { ScreenName } from "~/const";
import { developerFeatures } from "../../../experimental";
import FeatureRow from "LLM/features/Settings/screens/Experimental/FeatureRow";
import { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";

export { default as DeveloperCustomManifest } from "./CustomManifest";
export { default as ExchangeDeveloperMode } from "./ExchangeDeveloperMode";
export default function DeveloperSettings({
  navigation,
}: StackNavigatorProps<SettingsNavigatorStackParamList, ScreenName.DeveloperSettings>) {
  const { t } = useTranslation();
  return (
    <ScrollView>
      <TrackScreen category="Settings" name="Developer" />

      {developerFeatures.map(
        feat =>
          (!feat.shadow || (feat.shadow && !isEnvDefault(feat.name))) && (
            <FeatureRow key={feat.name} feature={feat} />
          ),
      )}
      <SettingsRow
        title={t("settings.developer.exchangeDeveloperMode.title")}
        desc={t("settings.developer.exchangeDeveloperMode.description")}
        onPress={() => navigation.navigate(ScreenName.ExchangeDeveloperMode)}
      />
      <SettingsRow
        title={t("settings.experimental.developerFeatures.platformManifest.title")}
        onPress={() => navigation.navigate(ScreenName.DeveloperCustomManifest)}
      />
      <SettingsRow
        title={t("settings.developer.customCALRef.title")}
        desc={t("settings.developer.customCALRef.description")}
        onPress={() => navigation.navigate(ScreenName.CustomCALRefInput)}
      />
    </ScrollView>
  );
}
