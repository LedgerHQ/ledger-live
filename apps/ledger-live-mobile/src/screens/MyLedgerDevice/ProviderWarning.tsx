import useEnv from "@features/platform-env";
import React from "react";
import { useTranslation } from "~/context/Locale";
import { Flex } from "@ledgerhq/native-ui";
import { useOpenMyLedgerSetting } from "LLM/features/Settings/hooks/useOpenMyLedgerSetting";
import Alert from "~/components/Alert";

const ProviderWarning = () => {
  const forcedProvider = useEnv("FORCE_PROVIDER");
  const devMode = useEnv("MANAGER_DEV_MODE");
  const oddProvider = forcedProvider !== 1;

  const { t } = useTranslation();
  const openSetting = useOpenMyLedgerSetting(oddProvider ? "provider" : "developerMode");

  return oddProvider || devMode ? (
    <Flex mt={4}>
      <Alert
        type="warning"
        learnMoreIsInternal
        learnMoreKey="settings.experimental.providerCTA"
        onLearnMore={openSetting}
      >
        {oddProvider
          ? devMode
            ? t("settings.experimental.providerDevMode", { forcedProvider })
            : t("settings.experimental.provider", { forcedProvider })
          : t("settings.experimental.devMode", { forcedProvider })}
      </Alert>
    </Flex>
  ) : null;
};

export default ProviderWarning;
