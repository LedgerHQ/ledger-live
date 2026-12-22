import React, { useState } from "react";
import PageHeader from "LLD/components/PageHeader";
import { useTranslation } from "react-i18next";
import type { Contact } from "@domain/entity-contact";
import type { ContactAvatarProps } from "@features/platform-contacts";
import { HistoryExport } from "./HistoryExport";
import { HistoryContactScope } from "./HistoryContactScope";
import { ActionsMenu } from "./HistoryPageHeader/ActionsMenu";

type Props = Readonly<{
  onBack?: () => void;
  onExportClick: () => void;
  showDustFilterOption: boolean;
  hideSmallValueTokenOperations: boolean;
  dustFilterThreshold: string;
  onToggleHideSmallValueTokenOperations: () => void;
  contact?: Contact;
  meAvatarUrl?: ContactAvatarProps["meAvatarUrl"];
  cardAssetName?: string;
}>;

export default function HistoryPageHeader({
  onBack,
  onExportClick,
  showDustFilterOption,
  hideSmallValueTokenOperations,
  dustFilterThreshold,
  onToggleHideSmallValueTokenOperations,
  contact,
  meAvatarUrl,
  cardAssetName,
}: Props) {
  const { t } = useTranslation();
  const [isExportDialogOpen, setExportDialogOpen] = useState(false);
  const cardScope = cardAssetName ? (
    <span className="body-1 text-muted" data-testid="history-card-scope">
      {t("history.cardAssetScope", { assetName: cardAssetName })}
    </span>
  ) : undefined;

  return (
    <>
      <HistoryExport isOpen={isExportDialogOpen} onOpenChange={setExportDialogOpen} />
      <PageHeader
        title={t("history.title")}
        extra={
          cardScope ??
          (contact ? (
            <HistoryContactScope contact={contact} meAvatarUrl={meAvatarUrl} />
          ) : undefined)
        }
        onBack={onBack}
        trailing={
          <ActionsMenu
            onExportClick={onExportClick}
            onOpenExportDialog={() => setExportDialogOpen(true)}
            showDustFilterOption={showDustFilterOption}
            hideSmallValueTokenOperations={hideSmallValueTokenOperations}
            dustFilterThreshold={dustFilterThreshold}
            onToggleHideSmallValueTokenOperations={onToggleHideSmallValueTokenOperations}
          />
        }
      />
    </>
  );
}
