import { useCallback, useEffect } from "react";
import type { Account } from "@ledgerhq/types-live";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { makeOptOutTransaction } from "@ledgerhq/live-common/families/xrp/tokens";
import type { Transaction, XrpTokenAccount } from "@ledgerhq/live-common/families/xrp/types";
import { useLocale } from "~/context/Locale";
import { useSignAndBroadcast } from "../components/SignAndBroadcast/useSignAndBroadcast";
import { useOwnerReserve } from "./useManageTokenViewModel";

export type Props = Readonly<{
  account: Account;
  tokenAccount: XrpTokenAccount;
  onSuccess: () => void;
  onDone: () => void;
}>;

export function useDeleteTokenViewModel(props: Props) {
  const { account, tokenAccount, onSuccess, onDone } = props;

  const { locale } = useLocale();
  const ownerReserve = useOwnerReserve(account.currency.id);

  const bridge = useAccountBridge<Transaction>(account);
  const bridgeTransaction = useBridgeTransaction<Transaction>(bridge, () => {
    return { account, transaction: makeOptOutTransaction(bridge, account, tokenAccount.token) };
  });

  const { transaction, updateAccount, updateTransaction } = bridgeTransaction;
  const bridgeAccount = bridgeTransaction.account;

  useEffect(() => {
    if (bridgeAccount === account) return;

    updateAccount(account);
    updateTransaction(tx => ({ ...tx }));
  }, [account, bridgeAccount, updateAccount, updateTransaction]);

  const signAndBroadcast = useSignAndBroadcast({
    account,
    transaction,
    token: tokenAccount.token,
    action: "delete",
    initialStep: tokenAccount.balance.gt(0) ? "blocked" : "confirm",
    onCancel: onDone,
    onExit: onDone,
  });

  const { showStep } = signAndBroadcast;

  // The confirmation shows refusals and preparation that may have changed since the failure
  const onRetry = useCallback(() => showStep("confirm"), [showStep]);

  const statusErrors = Object.values(bridgeTransaction.status.errors);
  const statusError = bridgeTransaction.bridgeError ?? statusErrors[0];

  const isTransactionReady = !bridgeTransaction.bridgePending && !!transaction;

  const unlockedAmount =
    ownerReserve.value &&
    formatCurrencyUnit(account.currency.units[0], ownerReserve.value, { showCode: true, locale });

  return {
    ...signAndBroadcast,
    unlockedAmount,
    statusError,
    onSuccess,
    onRetry,
    onContinue: signAndBroadcast.onSign,
    token: tokenAccount.token,
    isContinueDisabled: !isTransactionReady || !!statusError,
    isContinueLoading: bridgeTransaction.bridgePending,
  };
}
