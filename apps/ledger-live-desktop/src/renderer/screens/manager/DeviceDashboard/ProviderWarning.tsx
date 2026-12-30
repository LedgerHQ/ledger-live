import React from "react";
import { useTranslation } from "react-i18next";
import { useOpenMyLedgerSetting } from "LLD/features/Settings/hooks/useOpenMyLedgerSetting";
import Alert from "~/renderer/components/Alert";
import useEnv from "@features/platform-env";

const ProviderWarning = () => {
  const forcedProvider = useEnv("FORCE_PROVIDER");
  const devMode = useEnv("MANAGER_DEV_MODE");
  const oddProvider = forcedProvider !== 1;

  const { t } = useTranslation();
  const openSetting = useOpenMyLedgerSetting(oddProvider ? "provider" : "developerMode");

  return oddProvider || devMode ? (
    <Alert
      type="warning"
      title={
        oddProvider
          ? devMode
            ? t("settings.experimental.providerDevMode", { forcedProvider })
            : t("settings.experimental.provider", { forcedProvider })
          : t("settings.experimental.devMode", { forcedProvider })
      }
      learnMoreLabel={t("settings.experimental.providerCTA")}
      learnMoreIsInternal
      onLearnMore={openSetting}
    />
  ) : null;
};

export default ProviderWarning;
