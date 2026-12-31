import React from "react";
import { Trans } from "~/context/Locale";
import { InfoState } from "@shared/ui-info-state";

type InvalidProviderViewProps = Readonly<{
  isNewSettingsEnabled: boolean;
  onGoToSettings: () => void;
}>;

export function InvalidProviderView({
  isNewSettingsEnabled,
  onGoToSettings,
}: InvalidProviderViewProps) {
  const descriptionKey = isNewSettingsEnabled
    ? "deviceIntentExecutor.initialization.blocking.invalidProvider.descriptionNewSettings"
    : "deviceIntentExecutor.initialization.blocking.invalidProvider.description";
  return (
    <InfoState
      preset="error"
      size="hug"
      title={<Trans i18nKey="deviceIntentExecutor.initialization.blocking.invalidProvider.title" />}
      description={<Trans i18nKey={descriptionKey} />}
      primaryCta={{
        label: <Trans i18nKey="deviceIntentExecutor.initialization.cta.goToSettings" />,
        onPress: onGoToSettings,
      }}
      testID="device-initializer-invalid-provider"
    />
  );
}
