import { useTranslation } from "@shared/i18n";

export function useInitialDepositLabel(): string | undefined {
  const { t } = useTranslation();

  return t("stakePosition.details.initialDeposit");
}
