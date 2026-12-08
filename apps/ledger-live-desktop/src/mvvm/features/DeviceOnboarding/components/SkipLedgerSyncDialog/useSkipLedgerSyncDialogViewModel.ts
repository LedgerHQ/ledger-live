import { useTranslation } from "react-i18next";
import type { SkipLedgerSyncDialogProps, SkipLedgerSyncDialogViewProps } from "./types";

export function useSkipLedgerSyncDialogViewModel({
  isOpen,
  onClose,
  onClosePressed,
  onSkip,
  trackingProps,
}: SkipLedgerSyncDialogProps): SkipLedgerSyncDialogViewProps {
  const { t } = useTranslation();

  return {
    isOpen,
    trackingProps,
    ariaLabel: t("deviceOnboarding.skipLedgerSync.title"),
    title: t("deviceOnboarding.skipLedgerSync.title"),
    description: t("deviceOnboarding.skipLedgerSync.description"),
    confirmLabel: t("deviceOnboarding.skipLedgerSync.confirm"),
    goBackLabel: t("deviceOnboarding.skipLedgerSync.goBack"),
    onDismiss: () => {
      onClosePressed();
      onClose();
    },
    onGoBack: onClose,
    onConfirmSkip: onSkip,
  };
}
