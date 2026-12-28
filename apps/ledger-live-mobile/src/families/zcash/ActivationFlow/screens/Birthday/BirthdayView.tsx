import React from "react";
import { ScrollView } from "react-native";
import { Box, Button, Switch, Text } from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import Alert from "~/components/Alert";
import SafeAreaView from "~/components/SafeAreaView";
import { BirthdayDateField } from "../../components/BirthdayDateField";
import type { BirthdayViewModel } from "./useBirthdayViewModel";

export function BirthdayView({
  t,
  birthday,
  syncFromZero,
  invalid,
  blockHeight,
  showCostNotice,
  learnMoreUrl,
  onChangeBirthday,
  onToggleSyncFromZero,
  onContinue,
  trackScreen,
}: Readonly<BirthdayViewModel>) {
  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
      <TrackScreen {...trackScreen} />
      <ScrollView>
        <Box lx={{ padding: "s16", gap: "s16" }}>
          <Alert
            type="primary"
            title={t("zcash.activation.birthday.text")}
            learnMoreUrl={learnMoreUrl}
            learnMoreText={t("zcash.activation.birthday.cta")}
          />
          <BirthdayDateField
            label={t("zcash.activation.birthday.label")}
            value={birthday}
            disabled={syncFromZero}
            error={invalid}
            errorMessage={t("zcash.activation.birthday.error")}
            onChange={onChangeBirthday}
          />
          {blockHeight !== null ? (
            <Text typography="body3" lx={{ color: "muted" }} testID="zcash-birthday-height">
              {t("zcash.activation.birthday.height", { height: blockHeight })}
            </Text>
          ) : null}
          <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s12" }}>
            <Text typography="body2" lx={{ color: "base", flex: 1 }}>
              {t("zcash.activation.birthday.syncFromZero")}
            </Text>
            <Switch
              testID="zcash-sync-from-zero-switch"
              checked={syncFromZero}
              onCheckedChange={onToggleSyncFromZero}
            />
          </Box>
          {showCostNotice ? (
            <Alert
              type="warning"
              title={t("zcash.activation.birthday.costNotice")}
              testID="zcash-birthday-cost-notice"
            />
          ) : null}
        </Box>
      </ScrollView>
      <Box lx={{ padding: "s16" }}>
        <Button
          appearance="base"
          size="lg"
          isFull
          disabled={invalid}
          onPress={onContinue}
          testID="zcash-birthday-continue"
        >
          {t("common.continue")}
        </Button>
      </Box>
    </SafeAreaView>
  );
}
