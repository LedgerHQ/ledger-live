import { TrackScreen } from "@shared/analytics-react";
import React from "react";
import { useTranslation } from "~/context/Locale";
import { isEnvDefault } from "@shared/env";

import { Banner } from "@ledgerhq/lumen-ui-rnative";
import { experimentalFeatures } from "~/experimental";
import FeatureRow from "./FeatureRow";
import SettingsNavigationScrollView from "~/screens/Settings/SettingsNavigationScrollView";

export default function ExperimentalSettings() {
  const { t } = useTranslation();

  return (
    <SettingsNavigationScrollView>
      <TrackScreen category="Settings" name="Experimental" />
      <Banner appearance="warning" title={t("settings.experimental.disclaimer")} />
      {experimentalFeatures.map(feat =>
        !feat.shadow || (feat.shadow && !isEnvDefault(feat.name)) ? (
          <FeatureRow key={feat.name} feature={feat} />
        ) : null,
      )}
    </SettingsNavigationScrollView>
  );
}
