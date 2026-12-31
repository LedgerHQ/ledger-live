import React from "react";
import BigNumber from "bignumber.js";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { getCurrencyConfiguration } from "@ledgerhq/live-common/config/index";
import cryptoFactory from "@ledgerhq/live-common/families/cosmos/chain";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import { isStakingAccount, type AccountLike, type StakingAccount } from "@ledgerhq/types-live";
import type { Unit } from "@domain/entity-currency-unit";
import {
  AccountBalanceSummary,
  type BalanceItem,
} from "@features/flow-account-detail-balance-summary";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { useSettings } from "~/hooks";
import { discreetModeSelector } from "~/reducers/settings";
import { useDydxUsdcRewards } from "./useDydxUsdcRewards";

const USDC_UNIT: Unit = { name: "USDC", code: "USDC", magnitude: 6 };

const CosmosBalances = ({ account }: Readonly<{ account: CosmosAccount & StakingAccount }>) => {
  const { t } = useTranslation();
  const { locale } = useSettings();
  const discreet = useSelector(discreetModeSelector);
  const unit = useAccountUnit(account);
  const usdcRewards = useDydxUsdcRewards(account);
  const { delegatedBalance, unbondingBalance } = account.stakingResources;

  if (account.balance.lte(0) || (delegatedBalance.lte(0) && unbondingBalance.lte(0))) return null;

  const coinConfig = getCurrencyConfiguration(account.currency.id);
  const delegationDisabled =
    "disableDelegation" in coinConfig && coinConfig.disableDelegation === true;
  const format = (amount: BigNumber, amountUnit: Unit = unit) =>
    formatCurrencyUnit(amountUnit, amount, { showCode: true, locale });

  const items: BalanceItem[] = [
    {
      id: "available",
      label: t("account.availableBalance"),
      description: t("cosmos.info.available.description"),
      value: format(account.spendableBalance),
    },
  ];
  if (!delegationDisabled && delegatedBalance.gt(0)) {
    items.push({
      id: "delegated",
      label: t("account.delegatedAssets"),
      description: t("cosmos.info.delegated.description", {
        currencyName: account.currency.name,
      }),
      value: format(delegatedBalance),
    });
  }
  if (account.currency.id === "dydx") {
    items.push({
      id: "claimable",
      label: t("account.claimableRewards"),
      description: t("cosmos.info.claimable.description"),
      value: format(usdcRewards, USDC_UNIT),
    });
  }
  if (!delegationDisabled && unbondingBalance.gt(0)) {
    items.push({
      id: "undelegating",
      label: t("account.undelegating"),
      description: t("cosmos.info.undelegating.description", {
        numberOfDays: cryptoFactory(account.currency.id).unbondingPeriod,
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

const AccountDetailBalanceSummary = ({ account }: Readonly<{ account: AccountLike }>) =>
  account.type === "Account" && isStakingAccount(account) ? (
    <CosmosBalances account={account as CosmosAccount & StakingAccount} />
  ) : null;

export default AccountDetailBalanceSummary;
