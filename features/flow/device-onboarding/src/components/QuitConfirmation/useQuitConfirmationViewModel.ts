import { useTranslation } from "@shared/i18n";
import type { QuitConfirmationProps, QuitConfirmationViewProps } from "./QuitConfirmation.types";

export function useQuitConfirmationViewModel({
  isOpen,
  stepName,
  screenTracking,
  onContinue,
  onDismiss,
  onLeave,
}: QuitConfirmationProps): QuitConfirmationViewProps {
  const { t } = useTranslation();

  return {
    isOpen,
    title: t("deviceOnboarding.quitConfirmation.title"),
    description: t("deviceOnboarding.quitConfirmation.description"),
    restart: t("deviceOnboarding.quitConfirmation.restart", { step: stepName }),
    leaveLabel: t("deviceOnboarding.quitConfirmation.leave"),
    continueLabel: t("deviceOnboarding.quitConfirmation.continue"),
    screenTracking: screenTracking ?? null,
    onLeave,
    onContinue,
    onDismiss,
  };
}
