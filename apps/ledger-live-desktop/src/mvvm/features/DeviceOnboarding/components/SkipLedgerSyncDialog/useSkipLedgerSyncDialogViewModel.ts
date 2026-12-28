import { useTranslation } from "react-i18next";
import type { SkipLedgerSyncDialogProps, SkipLedgerSyncDialogViewProps } from "./types";

export function useSkipLedgerSyncDialogViewModel({
  isOpen,
  onClose,
  onClosePressed,
  onGoBackPressed,
  onActivate,
  onSkip,
  declineAction = "goBack",
  trackingProps,
}: SkipLedgerSyncDialogProps): SkipLedgerSyncDialogViewProps {
  const { t } = useTranslation();
  const enablesSync = declineAction === "enableSync";

  return {
    isOpen,
    trackingProps,
    ariaLabel: t("deviceOnboarding.skipLedgerSync.title"),
    title: t("deviceOnboarding.skipLedgerSync.title"),
    description: t("deviceOnboarding.skipLedgerSync.description"),
    confirmLabel: t("deviceOnboarding.skipLedgerSync.confirm"),
    goBackLabel: t(
      enablesSync
        ? "deviceOnboarding.skipLedgerSync.enableSync"
        : "deviceOnboarding.skipLedgerSync.goBack",
    ),
    onDismiss: () => {
      onClosePressed();
      onClose();
    },
    onGoBack: enablesSync
      ? onActivate
      : () => {
          onGoBackPressed?.();
          onClose();
        },
    onConfirmSkip: onSkip,
  };
}
