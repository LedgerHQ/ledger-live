import React from "react";
import { WarningFill } from "@ledgerhq/lumen-ui-react/symbols";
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
        <ul
          className="list-disc pl-24 text-left body-2 text-base"
          data-testid="os-update-deprecated-apps-list"
        >
          {appNames.map(appName => (
            <li key={appName}>{appName}</li>
          ))}
        </ul>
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
