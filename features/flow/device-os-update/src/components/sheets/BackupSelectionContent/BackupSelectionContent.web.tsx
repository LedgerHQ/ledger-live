import React from "react";
import {
  DescriptionItem,
  DescriptionItemLabel,
  DescriptionItemLeading,
  DescriptionItemTrailing,
  DescriptionItemValue,
} from "@ledgerhq/lumen-ui-react";
import { InfoState } from "@shared/ui-info-state";
import { Trans } from "@shared/i18n";
import { HistoryIcon } from "../../HistoryIcon/HistoryIcon";
import { useBackupSelectionContentViewModel } from "./useBackupSelectionContentViewModel";

type BackupSelectionContentProps = Readonly<{
  productName: string;
  backupCreatedAt: Date;
  onUseExisting: () => void;
  onCreateNew: () => void;
}>;

export function BackupSelectionContent({
  productName,
  backupCreatedAt,
  onUseExisting,
  onCreateNew,
}: BackupSelectionContentProps) {
  const { lastSave } = useBackupSelectionContentViewModel(backupCreatedAt);

  return (
    <InfoState
      preset="spot"
      spotProps={{ icon: HistoryIcon }}
      size="hug"
      title={<Trans i18nKey="osUpdates.backupSelection.title" />}
      description={
        <Trans i18nKey="osUpdates.backupSelection.description" values={{ productName }} />
      }
      content={
        <div
          className="rounded-md bg-muted p-16"
          data-testid="os-update-backup-selection-last-save"
        >
          <DescriptionItem>
            <DescriptionItemLeading>
              <DescriptionItemLabel>
                <Trans i18nKey="osUpdates.backupSelection.lastSave" />
              </DescriptionItemLabel>
            </DescriptionItemLeading>
            <DescriptionItemTrailing>
              <DescriptionItemValue>
                <Trans i18nKey="osUpdates.backupSelection.lastSaveDate" values={lastSave} />
              </DescriptionItemValue>
            </DescriptionItemTrailing>
          </DescriptionItem>
        </div>
      }
      primaryCta={{
        label: <Trans i18nKey="osUpdates.backupSelection.createNew" />,
        onPress: onCreateNew,
        testID: "os-update-create-new-backup",
      }}
      secondaryCta={{
        label: <Trans i18nKey="osUpdates.backupSelection.useExisting" />,
        onPress: onUseExisting,
        testID: "os-update-use-existing-backup",
      }}
      testID="os-update-backup-selection"
    />
  );
}
