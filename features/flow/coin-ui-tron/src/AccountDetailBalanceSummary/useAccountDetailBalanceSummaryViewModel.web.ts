import { useTranslation } from "@shared/i18n";
import type { AccountBalanceSummaryProps } from "@features/flow-account-detail-balance-summary";
import type { CoinUIAccountProps } from "@features/platform-coin-ui";
import { useTronBalanceSummary } from "../useTronBalanceSummary";

export function useAccountDetailBalanceSummaryViewModel(
  props: CoinUIAccountProps,
  discreet: boolean,
): AccountBalanceSummaryProps | null {
  const { t } = useTranslation();
  const summary = useTronBalanceSummary(props, { discreet });

  if (!summary) return null;

  return {
    items: [
      {
        id: "available",
        label: t("account.availableBalance"),
        description: t("account.availableBalanceTooltip"),
        value: summary.available,
      },
      {
        id: "frozen",
        label: t("account.frozenAssets"),
        description: t("account.frozenAssetsTooltip"),
        value: summary.frozen,
      },
      {
        id: "bandwidth",
        label: t("account.bandwidth"),
        description: t("account.bandwidthTooltip"),
        value: summary.bandwidth,
      },
      {
        id: "energy",
        label: t("account.energy"),
        description: t("account.energyTooltip"),
        value: summary.energy,
      },
    ],
    discreet,
    testID: "account-detail-tron-balance-summary",
  };
}
