import React, { useCallback } from "react";
import { Linking, ScrollView } from "react-native";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { Trans, useTranslation } from "~/context/Locale";
import { urls } from "~/utils/urls";
import { useLocalizedUrl } from "LLM/hooks/useLocalizedUrls";

type Props = {
  onAllow: () => void;
  onCancel: () => void;
};

const bulletPointTranslationKeys = [
  "aleo.addAccount.stepViewKeyWarning.bullets.0",
  "aleo.addAccount.stepViewKeyWarning.bullets.1",
  "aleo.addAccount.stepViewKeyWarning.bullets.2",
  "aleo.addAccount.stepViewKeyWarning.bullets.3",
];

export default function ViewKeyWarningIntro({ onAllow, onCancel }: Props) {
  const { t } = useTranslation();
  const learnMoreUrl = useLocalizedUrl(urls.aleo.learnMore);

  const allow = useCallback(() => {
    void track("AleoAddAccountViewKeyWarningContinue", { addAccountFlow: NEW_ADD_ACCOUNT_FLOW });
    onAllow();
  }, [onAllow]);

  const cancel = useCallback(() => {
    void track("AleoAddAccountViewKeyWarningCancel", { addAccountFlow: NEW_ADD_ACCOUNT_FLOW });
    onCancel();
  }, [onCancel]);

  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }} testID="aleo-view-key-warning-screen">
      <TrackScreen
        category="AleoAddAccountFlow"
        name="View key warning"
        addAccountFlow={NEW_ADD_ACCOUNT_FLOW}
      />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <Box lx={{ flex: 1, gap: "s16", paddingHorizontal: "s16", paddingTop: "s16" }}>
          <Text typography="heading4SemiBold" lx={{ color: "base" }}>
            {t("aleo.addAccount.stepViewKeyWarning.title")}
          </Text>
          <Text typography="body2" lx={{ color: "muted" }}>
            <Trans i18nKey="aleo.addAccount.stepViewKeyWarning.description">
              <Text
                typography="body2"
                lx={{ color: "interactive" }}
                onPress={() => Linking.openURL(learnMoreUrl)}
                accessibilityRole="link"
              />
            </Trans>
          </Text>
          <Box lx={{ gap: "s12" }}>
            {bulletPointTranslationKeys.map(i18nKey => (
              <Box key={i18nKey} lx={{ flexDirection: "row", alignItems: "flex-start", gap: "s8" }}>
                <Text typography="body2" lx={{ color: "muted" }}>
                  •
                </Text>
                <Text typography="body2" lx={{ color: "base", flex: 1 }}>
                  <Trans i18nKey={i18nKey} />
                </Text>
              </Box>
            ))}
          </Box>
        </Box>
      </ScrollView>
      <Box lx={{ gap: "s8", padding: "s16" }}>
        <Button
          appearance="base"
          size="lg"
          isFull
          onPress={allow}
          testID="aleo-view-key-warning-allow-button"
        >
          {t("aleo.addAccount.stepViewKeyWarning.cta.allow")}
        </Button>
        <Button
          appearance="gray"
          size="lg"
          isFull
          onPress={cancel}
          testID="aleo-view-key-warning-cancel-button"
        >
          {t("aleo.addAccount.stepViewKeyWarning.cta.cancel")}
        </Button>
      </Box>
    </SafeAreaView>
  );
}
