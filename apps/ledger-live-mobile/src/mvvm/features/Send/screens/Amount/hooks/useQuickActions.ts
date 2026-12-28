import { useMemo, useState } from "react";
import BigNumber from "bignumber.js";
import { useTranslation } from "~/context/Locale";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import { useMaybeAccountUnit } from "LLM/hooks/useAccountUnit";
import { areAmountsEqual } from "@ledgerhq/live-common/flows/send/amount/utils/amount";
import type { AmountScreenQuickAction } from "../types";
import {
  getAccountCurrency,
  getMainAccount,
} from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { sendFeatures } from "@ledgerhq/live-common/bridge/descriptor/send/features";

type UseQuickActionsParams = Readonly<{
  account: AccountLike;
  parentAccount: Account | null;
  transaction: Transaction;
  /**
   * Stable balance reference (selected balance pool, spendableBalance or balance, without
   * subtracting fees).
   * Using the raw balance—not maxAvailable—ensures percentage buttons always compute
   * against the same base regardless of how estimated fees fluctuate as the transaction
   * amount changes (important for UTXO coins like Bitcoin where fees are amount-dependent).
   */
  availableBalance: BigNumber;
  /** The account can't pay for any send. Estimated fees don't count: they move with the amount. */
  disabled: boolean;
  onSetAmountFromRatio: (amount: BigNumber) => void;
  onSelectMax: () => void;
}>;

const QUICK_ACTIONS_CONFIG = [
  { id: "quarter", ratio: 0.25 },
  { id: "half", ratio: 0.5 },
  { id: "threeQuarters", ratio: 0.75 },
];

type QuickActionConfig = {
  id: string;
  label: string;
  onPress: () => void;
  active: boolean;
  disabled: boolean;
  untracked?: boolean;
};

const TOLERANCE_MAGNITUDE_CAP = 8;

export function useQuickActions({
  account,
  parentAccount,
  transaction,
  availableBalance,
  disabled,
  onSetAmountFromRatio,
  onSelectMax,
}: UseQuickActionsParams): AmountScreenQuickAction[] {
  const { t } = useTranslation();
  const [lastSelection, setLastSelection] = useState<null | {
    id: string;
    amount: BigNumber;
  }>(null);
  const mainAccount = useMemo(
    () => getMainAccount(account, parentAccount ?? undefined),
    [account, parentAccount],
  );
  const accountCurrency = useMemo(() => getAccountCurrency(mainAccount), [mainAccount]);
  const amountCurrency = useMemo(() => getAccountCurrency(account), [account]);
  const accountUnit = useMaybeAccountUnit(mainAccount) ?? accountCurrency.units[0];

  const tolerance = useMemo(() => {
    const magnitude = Math.min(Math.max(accountUnit.magnitude, 0), TOLERANCE_MAGNITUDE_CAP);
    return new BigNumber(1).shiftedBy(-magnitude);
  }, [accountUnit.magnitude]);

  const quickActions = useMemo(() => {
    const currentAmount = transaction.amount ?? new BigNumber(0);

    const actions: QuickActionConfig[] = QUICK_ACTIONS_CONFIG.map(config => {
      const targetAmount = sendFeatures.roundAmount(
        amountCurrency,
        availableBalance.multipliedBy(config.ratio).integerValue(BigNumber.ROUND_DOWN),
      );

      const matchesTarget = areAmountsEqual(currentAmount, targetAmount, tolerance);
      const explicitlySelected =
        lastSelection?.id === config.id &&
        areAmountsEqual(currentAmount, lastSelection.amount, tolerance);
      const isActive =
        !transaction.useAllAmount &&
        (explicitlySelected || (matchesTarget && !currentAmount.isZero()));

      return {
        id: config.id,
        label: t(`send.newSendFlow.quickActions.${config.id}`),
        onPress: () => {
          if (isActive) return;
          setLastSelection({ id: config.id, amount: targetAmount });
          onSetAmountFromRatio(targetAmount);
        },
        active: isActive,
        disabled,
      };
    });

    const canSendMax = sendFeatures.canSendMax(amountCurrency);
    const isMaxActive = transaction.useAllAmount ?? false;
    actions.push({
      id: "max",
      label: t("send.newSendFlow.quickActions.max"),
      onPress: () => {
        if (isMaxActive) return;
        setLastSelection(null);
        onSelectMax();
      },
      active: isMaxActive,
      disabled: disabled || !canSendMax,
      untracked: true,
    });

    return actions;
  }, [
    lastSelection,
    availableBalance,
    disabled,
    onSelectMax,
    onSetAmountFromRatio,
    t,
    transaction.amount,
    transaction.useAllAmount,
    tolerance,
    amountCurrency,
  ]);

  return quickActions;
}
