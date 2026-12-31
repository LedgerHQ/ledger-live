import React from "react";
import { ScrollView } from "react-native";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import Alert from "~/components/Alert";
import SafeAreaView from "~/components/SafeAreaView";
import type { ConfirmationViewModel } from "./useConfirmationViewModel";

export function ConfirmationView({
  t,
  learnMoreUrl,
  onLater,
  onStartSync,
  trackScreen,
}: Readonly<ConfirmationViewModel>) {
  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
      <TrackScreen {...trackScreen} />
      <ScrollView>
        <Box lx={{ padding: "s16", gap: "s16" }}>
          <Text typography="heading3SemiBold" lx={{ color: "base" }}>
            {t("zcash.activation.confirmation.title")}
          </Text>
          <Text typography="body2" lx={{ color: "muted" }}>
            {t("zcash.activation.confirmation.text")}
          </Text>
          <Alert
            type="primary"
            title={t("zcash.activation.confirmation.info")}
            learnMoreUrl={learnMoreUrl}
            learnMoreText={t("zcash.activation.birthday.cta")}
          />
          <Alert type="warning" title={t("zcash.activation.confirmation.warning")} />
        </Box>
      </ScrollView>
      <Box lx={{ padding: "s16", gap: "s8" }}>
        <Button
          appearance="base"
          size="lg"
          isFull
          onPress={onStartSync}
          testID="zcash-confirmation-start-sync"
        >
          {t("zcash.activation.confirmation.startSync")}
        </Button>
        <Button
          appearance="gray"
          size="lg"
          isFull
          onPress={onLater}
          testID="zcash-confirmation-later"
        >
          {t("zcash.activation.confirmation.later")}
        </Button>
      </Box>
    </SafeAreaView>
  );
}
