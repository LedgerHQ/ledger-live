import React from "react";
import { WarningFill } from "@ledgerhq/lumen-ui-react/symbols";
import { InfoState } from "@shared/ui-info-state";
import { Trans } from "@shared/i18n";
import type { BackupBannerConfirmation } from "./useBackupBannerViewModel";

type BackupConfirmationContentProps = Readonly<{
  kind: BackupBannerConfirmation;
  onConfirm: () => void;
  onCancel: () => void;
}>;

export function BackupConfirmationContent({
  kind,
  onConfirm,
  onCancel,
}: BackupConfirmationContentProps) {
  return (
    <InfoState
      preset="spot"
      spotProps={{ icon: WarningFill, appearance: "warning" }}
      size="hug"
      title={<Trans i18nKey={`osUpdates.${kind}Confirmation.title`} />}
      description={<Trans i18nKey={`osUpdates.${kind}Confirmation.description`} />}
      primaryCta={{
        label: <Trans i18nKey={`osUpdates.${kind}Confirmation.confirm`} />,
        onPress: onConfirm,
        testID: `backup-${kind}-confirmation-confirm`,
      }}
      secondaryCta={{
        label: <Trans i18nKey={`osUpdates.${kind}Confirmation.cancel`} />,
        onPress: onCancel,
        testID: `backup-${kind}-confirmation-cancel`,
      }}
      testID={`backup-${kind}-confirmation`}
    />
  );
}
