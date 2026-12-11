import React from "react";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { WarningFill } from "@ledgerhq/lumen-ui-rnative/symbols";
import { InfoState } from "@shared/ui-info-state";
import { Trans } from "@shared/i18n";

type DeprecatedAppsContentProps = Readonly<{
  productName: string;
  appNames: readonly string[];
  onContinue: () => void;
  onCancel: () => void;
}>;

export function DeprecatedAppsContent({
  productName,
  appNames,
  onContinue,
  onCancel,
}: DeprecatedAppsContentProps) {
  return (
    <InfoState
      preset="spot"
      spotProps={{ icon: WarningFill, appearance: "warning" }}
      size="hug"
      title={<Trans i18nKey="osUpdates.deprecatedApps.title" />}
      description={
        <Trans i18nKey="osUpdates.deprecatedApps.description" values={{ productName }} />
      }
      content={
        <Box lx={{ alignItems: "flex-start" }} testID="os-update-deprecated-apps-list">
          {appNames.map(appName => (
            <Text key={appName} typography="body2" lx={{ color: "base" }}>
              {`\u2022 ${appName}`}
            </Text>
          ))}
        </Box>
      }
      primaryCta={{
        label: <Trans i18nKey="osUpdates.actions.continueOsUpdate" />,
        onPress: onContinue,
      }}
      secondaryCta={{
        label: <Trans i18nKey="osUpdates.actions.cancelOsUpdate" />,
        onPress: onCancel,
      }}
      testID="os-update-deprecated-apps"
    />
  );
}
