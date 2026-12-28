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
        <Trans
          i18nKey="osUpdates.deprecatedApps.description"
          values={{ productName }}
          components={{ bold: <span className="body-2-semi-bold" /> }}
        />
      }
      content={
        <div className="flex flex-col gap-16 text-center">
          <ul
            className="list-none body-2-semi-bold text-error"
            data-testid="os-update-deprecated-apps-list"
          >
            {appNames.map(appName => (
              <li key={appName}>{appName}</li>
            ))}
          </ul>
          <p className="text-center body-2-semi-bold text-base">
            <Trans i18nKey="osUpdates.deprecatedApps.confirmation" />
          </p>
        </div>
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
