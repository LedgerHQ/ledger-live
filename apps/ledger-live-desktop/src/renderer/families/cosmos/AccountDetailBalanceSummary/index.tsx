import React from "react";
import BigNumber from "bignumber.js";
import { useTranslation } from "react-i18next";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { getCurrencyConfiguration } from "@ledgerhq/live-common/config/index";
import cryptoFactory from "@ledgerhq/live-common/families/cosmos/chain";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import { isStakingAccount, type StakingAccount, type TokenAccount } from "@ledgerhq/types-live";
import type { Unit } from "@domain/entity-currency-unit";
import {
  AccountBalanceSummary,
  type BalanceItem,
} from "@features/flow-account-detail-balance-summary";
import { useSelector } from "LLD/hooks/redux";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import { useMaybeAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { localeSelector } from "~/renderer/reducers/settings";
import { useDydxUsdcRewards } from "./useDydxUsdcRewards";

const USDC_UNIT: Unit = { name: "USDC", code: "USDC", magnitude: 6 };

const CosmosBalances = ({ account }: { account: CosmosAccount & StakingAccount }) => {
  const { t } = useTranslation();
  const discreet = useDiscreetMode();
  const locale = useSelector(localeSelector);
  const unit = useMaybeAccountUnit(account);
  const usdcRewards = useDydxUsdcRewards(account);

  if (!unit) return null;

  const { delegatedBalance, unbondingBalance } = account.stakingResources;
  const coinConfig = getCurrencyConfiguration(account.currency.id);
  const delegationDisabled =
    "disableDelegation" in coinConfig && coinConfig.disableDelegation === true;
  const format = (amount: BigNumber, amountUnit: Unit = unit) =>
    formatCurrencyUnit(amountUnit, amount, {
      disableRounding: false,
      alwaysShowSign: false,
      showCode: true,
      locale,
    });

  const items: BalanceItem[] = [
    {
      id: "available",
      label: t("account.availableBalance"),
      description: t("account.availableBalanceTooltip"),
      value: format(account.spendableBalance),
    },
  ];
  if (!delegationDisabled) {
    items.push({
      id: "delegated",
      label: t("account.delegatedAssets"),
      description: t("account.delegatedTooltip"),
      value: format(delegatedBalance),
    });
  }
  if (account.currency.id === "dydx") {
    items.push({
      id: "claimable",
      label: t("account.claimableRewards"),
      description: t("account.claimableRewardsTooltip"),
      value: format(usdcRewards, USDC_UNIT),
    });
  }
  if (!delegationDisabled && unbondingBalance.gt(0)) {
    items.push({
      id: "undelegating",
      label: t("account.undelegating"),
      description: t("account.undelegatingTooltip", {
        timelockInDays: cryptoFactory(account.currency.id).unbondingPeriod,
      }),
      value: format(unbondingBalance),
    });
  }

  return (
    <AccountBalanceSummary
      items={items}
      discreet={discreet}
      testID="account-detail-cosmos-balance-summary"
    />
  );
};

const AccountDetailBalanceSummary = ({ account }: { account: CosmosAccount | TokenAccount }) =>
  account.type === "Account" && isStakingAccount(account) ? (
    <CosmosBalances account={account} />
  ) : null;

export default AccountDetailBalanceSummary;
