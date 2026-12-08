import { useCallback, useEffect } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { Account } from "@ledgerhq/types-live";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { getMinimumAmount, makeOptOutTransaction } from "@ledgerhq/live-common/families/xrp/tokens";
import type { Transaction, XrpTokenAccount } from "@ledgerhq/live-common/families/xrp/types";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { useLocale } from "~/context/Locale";
import { navigateToSwapTab } from "~/screens/Swap/navigation/navigateToSwapTab";
import { useSignAndBroadcast } from "../components/SignAndBroadcast/useSignAndBroadcast";
import { useOwnerReserve } from "../components/useTokenNetworkData";

export type Props = Readonly<{
  account: Account;
  tokenAccount: XrpTokenAccount;
  onSuccess: () => void;
  onDone: () => void;
}>;

export function useDeleteTokenViewModel(props: Props) {
  const { account, tokenAccount, onSuccess, onDone } = props;

  const navigation = useNavigation<NativeStackNavigationProp<BaseNavigatorStackParamList>>();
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

  const signAndBroadcast = useSignAndBroadcast<"blocked" | "confirm" | "feeError">({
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

  const { status } = bridgeTransaction;
  const feeMinimum = getMinimumAmount(status.errors.amount);
  const feeError = feeMinimum ? status.errors.amount : undefined;
  const refusal = Object.values(status.errors).find(error => error !== feeError);
  const statusError = bridgeTransaction.bridgeError ?? refusal;

  const onContinue = useCallback(() => {
    if (feeMinimum) {
      showStep("feeError");
      return;
    }

    signAndBroadcast.onSign();
  }, [feeMinimum, showStep, signAndBroadcast]);

  const onSwap = useCallback(() => {
    navigateToSwapTab({
      navigation,
      params: { toCurrencyId: account.currency.id, toAccountId: account.id },
    });
  }, [account, navigation]);

  const isTransactionReady = !bridgeTransaction.bridgePending && !!transaction;

  const unlockedAmount =
    ownerReserve.value &&
    formatCurrencyUnit(account.currency.units[0], ownerReserve.value, { showCode: true, locale });

  return {
    ...signAndBroadcast,
    unlockedAmount,
    statusError,
    feeMinimum,
    onSuccess,
    onRetry,
    onSwap,
    onContinue,
    token: tokenAccount.token,
    isContinueDisabled: !isTransactionReady || !!statusError,
    isContinueLoading: bridgeTransaction.bridgePending,
  };
}
