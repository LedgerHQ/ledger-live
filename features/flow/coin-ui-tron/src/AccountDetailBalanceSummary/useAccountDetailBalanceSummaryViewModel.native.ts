import { useSelector } from "react-redux";
import {
  selectAccountTronResources,
  type AccountFamilyTronState,
} from "@domain/entity-account-family-tron";
import type { AccountBalanceSummaryProps } from "@features/flow-account-detail-balance-summary";
import type { CoinUIAccountProps } from "@features/platform-coin-ui";
import { useTranslation } from "@shared/i18n";
import { useTronBalanceSummary } from "../useTronBalanceSummary";

const EMPTY_FIGURE = "-";

type RootState = { accountFamilyTron: AccountFamilyTronState };

export function useAccountDetailBalanceSummaryViewModel(
  props: CoinUIAccountProps,
  discreet: boolean,
): AccountBalanceSummaryProps | null {
  const { t, i18n } = useTranslation();
  const summary = useTronBalanceSummary(props);
  const resources = useSelector((state: RootState) =>
    selectAccountTronResources(state, props.accountUUID),
  );

  if (!summary || !resources) return null;

  const figure = (units: string) =>
    Number(units) > 0 ? new Intl.NumberFormat(i18n.language).format(Number(units)) : EMPTY_FIGURE;

  return {
    items: [
      {
        id: "available",
        label: t("account.availableBalance"),
        description: t("tron.info.available.description"),
        value: summary.available,
      },
      {
        id: "frozen",
        label: t("account.tronFrozen"),
        description: t("tron.info.frozen.description"),
        value: String(resources.tronPower),
        sensitive: false,
      },
      {
        id: "bandwidth",
        label: t("account.bandwidth"),
        description: t("tron.info.bandwidth.description"),
        value: figure(resources.bandwidth),
        sensitive: false,
      },
      {
        id: "energy",
        label: t("account.energy"),
        description: t("tron.info.energy.description"),
        value: figure(resources.energy),
        sensitive: false,
      },
    ],
    discreet,
    testID: "account-detail-tron-balance-summary",
  };
}
