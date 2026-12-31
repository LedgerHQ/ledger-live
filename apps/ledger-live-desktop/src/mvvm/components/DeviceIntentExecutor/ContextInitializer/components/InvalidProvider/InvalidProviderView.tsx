import React from "react";
import { useTranslation } from "react-i18next";
import { InfoState } from "@shared/ui-info-state";

type InvalidProviderViewProps = Readonly<{
  isNewSettingsEnabled: boolean;
  onGoToSettings: () => void;
}>;

export function InvalidProviderView({
  isNewSettingsEnabled,
  onGoToSettings,
}: InvalidProviderViewProps) {
  const { t } = useTranslation();
  const descriptionKey = isNewSettingsEnabled
    ? "deviceIntentExecutor.initialization.blocking.invalidProvider.descriptionNewSettings"
    : "deviceIntentExecutor.initialization.blocking.invalidProvider.description";

  return (
    <InfoState
      preset="error"
      size="hug"
      title={t("deviceIntentExecutor.initialization.blocking.invalidProvider.title")}
      description={t(descriptionKey)}
      primaryCta={{
        label: t("deviceIntentExecutor.initialization.cta.goToSettings"),
        onPress: onGoToSettings,
      }}
      testID="device-initializer-invalid-provider"
    />
  );
}
