import React from "react";
import BigNumber from "bignumber.js";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { hasMinimumBondBalance } from "@ledgerhq/live-common/families/polkadot/logic";
import { usePolkadotMinimumBondBalance } from "@ledgerhq/live-common/families/polkadot/react";
import type { PolkadotAccount } from "@ledgerhq/live-common/families/polkadot/types";
import type { AccountLike } from "@ledgerhq/types-live";
import {
  AccountBalanceSummary,
  type BalanceItem,
} from "@features/flow-account-detail-balance-summary";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { useSettings } from "~/hooks";
import { discreetModeSelector } from "~/reducers/settings";

const PolkadotBalances = ({ account }: Readonly<{ account: PolkadotAccount }>) => {
  const { t } = useTranslation();
  const { locale } = useSettings();
  const discreet = useSelector(discreetModeSelector);
  const unit = useAccountUnit(account);
  const minimumBondBalance = usePolkadotMinimumBondBalance(account.currency);

  if (account.balance.lte(0)) return null;

  const { lockedBalance, unlockingBalance, unlockedBalance } = account.polkadotResources;
  const format = (amount: BigNumber) =>
    formatCurrencyUnit(unit, amount, { showCode: true, locale });
  const bonded = lockedBalance.minus(unlockingBalance);
  const unbonding = unlockingBalance.minus(unlockedBalance);

  const items: BalanceItem[] = [
    {
      id: "available",
      label: t("account.availableBalance"),
      description: t("polkadot.info.available.description"),
      value: format(account.spendableBalance),
    },
  ];
  if (bonded.gt(0)) {
    items.push({
      id: "bonded",
      label: t("polkadot.lockedBalance"),
      description: hasMinimumBondBalance(account, minimumBondBalance)
        ? t("polkadot.info.locked.description")
        : t("polkadot.bondedBalanceBelowMinimum", {
            minimumBondBalance: format(minimumBondBalance),
          }),
      value: format(bonded),
    });
  }
  if (unbonding.gt(0)) {
    items.push({
      id: "unbonding",
      label: t("polkadot.unlockingBalance"),
      description: t("polkadot.info.unlocking.description"),
      value: format(unbonding),
    });
  }
  if (unlockedBalance.gt(0)) {
    items.push({
      id: "unbonded",
      label: t("polkadot.unlockedBalance"),
      description: t("polkadot.info.unlocked.description"),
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

const AccountDetailBalanceSummary = ({ account }: Readonly<{ account: AccountLike }>) =>
  account.type === "Account" && (account as PolkadotAccount).polkadotResources ? (
    <PolkadotBalances account={account as PolkadotAccount} />
  ) : null;

export default AccountDetailBalanceSummary;
