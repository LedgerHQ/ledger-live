import React from "react";
import BigNumber from "bignumber.js";
import { useTranslation } from "react-i18next";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { hasMinimumBondBalance } from "@ledgerhq/live-common/families/polkadot/logic";
import { usePolkadotMinimumBondBalance } from "@ledgerhq/live-common/families/polkadot/react";
import type { PolkadotAccount } from "@ledgerhq/live-common/families/polkadot/types";
import type { TokenAccount } from "@ledgerhq/types-live";
import {
  AccountBalanceSummary,
  type BalanceItem,
} from "@features/flow-account-detail-balance-summary";
import { useSelector } from "LLD/hooks/redux";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import { useMaybeAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { localeSelector } from "~/renderer/reducers/settings";

const PolkadotBalances = ({ account }: { account: PolkadotAccount }) => {
  const { t } = useTranslation();
  const discreet = useDiscreetMode();
  const locale = useSelector(localeSelector);
  const unit = useMaybeAccountUnit(account);
  const minimumBondBalance = usePolkadotMinimumBondBalance(account.currency);

  if (!unit) return null;

  const { lockedBalance, unlockingBalance, unlockedBalance } = account.polkadotResources;
  const format = (amount: BigNumber) =>
    formatCurrencyUnit(unit, amount, { showCode: true, locale });

  const items: BalanceItem[] = [
    {
      id: "available",
      label: t("account.availableBalance"),
      description: t("account.availableBalanceTooltip"),
      value: format(account.spendableBalance),
    },
  ];
  if (lockedBalance.gt(0)) {
    items.push({
      id: "bonded",
      label: t("polkadot.lockedBalance"),
      description: hasMinimumBondBalance(account, minimumBondBalance)
        ? t("polkadot.lockedTooltip")
        : t("polkadot.bondedBalanceBelowMinimum", {
            minimumBondBalance: format(minimumBondBalance),
          }),
      value: format(lockedBalance.minus(unlockingBalance)),
    });
  }
  if (unlockingBalance.gt(0)) {
    items.push({
      id: "unbonding",
      label: t("polkadot.unlockingBalance"),
      description: t("polkadot.unlockingTooltip"),
      value: format(unlockingBalance.minus(unlockedBalance)),
    });
  }
  if (unlockedBalance.gt(0)) {
    items.push({
      id: "unbonded",
      label: t("polkadot.unlockedBalance"),
      description: t("polkadot.unlockedTooltip"),
      value: format(unlockedBalance),
    });
  }

  return (
    <AccountBalanceSummary
      items={items}
      discreet={discreet}
      testID="account-detail-polkadot-balance-summary"
    />
  );
};

const AccountDetailBalanceSummary = ({ account }: { account: PolkadotAccount | TokenAccount }) =>
  account.type === "Account" && account.polkadotResources ? (
    <PolkadotBalances account={account} />
  ) : null;

export default AccountDetailBalanceSummary;
