import React from "react";
import {
  Button,
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
} from "@ledgerhq/lumen-ui-react";
import { useTranslation } from "@shared/i18n";
import { BackupConfirmationDialog } from "./BackupConfirmationDialog";
import { useBackupBannerViewModel, type BackupBannerProps } from "./useBackupBannerViewModel";

export function BackupBanner(props: BackupBannerProps) {
  const { t } = useTranslation();
  const {
    isVisible,
    confirmation,
    onRestore,
    onDelete,
    onDismissConfirmation,
    onCancelConfirmation,
    onConfirmRestore,
    onConfirmDelete,
  } = useBackupBannerViewModel(props);

  if (!isVisible) return null;

  return (
    <>
      <Card type="info" className="bg-accent" data-testid="backup-banner">
        <CardHeader>
          <CardLeading>
            <CardContent>
              <CardContentTitle>
                <span className="text-black">{t("osUpdates.backupBanner.title")}</span>
              </CardContentTitle>
              <CardContentDescription>
                <span className="text-black">{t("osUpdates.backupBanner.description")}</span>
              </CardContentDescription>
            </CardContent>
          </CardLeading>
          <CardTrailing>
            <div className="flex gap-8">
              <Button
                appearance="gray"
                size="sm"
                disabled={props.disabled}
                onClick={onRestore}
                data-testid="backup-banner-restore"
              >
                {t("osUpdates.backupBanner.restore")}
              </Button>
              <Button
                appearance="base"
                size="sm"
                disabled={props.disabled}
                onClick={onDelete}
                data-testid="backup-banner-delete"
              >
                {t("osUpdates.backupBanner.delete")}
              </Button>
            </div>
          </CardTrailing>
        </CardHeader>
      </Card>
      <BackupConfirmationDialog
        confirmation={confirmation}
        onConfirmRestore={onConfirmRestore}
        onConfirmDelete={onConfirmDelete}
        onCancel={onCancelConfirmation}
        onDismiss={onDismissConfirmation}
      />
    </>
  );
}
