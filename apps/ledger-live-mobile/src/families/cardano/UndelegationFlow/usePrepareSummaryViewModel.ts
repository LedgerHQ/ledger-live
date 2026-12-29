import { useCallback, useEffect, useState } from "react";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import {
  canPrepareUndelegation,
  type UndelegationPreparation,
} from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount, Transaction } from "@ledgerhq/live-common/families/cardano/types";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { useLocale } from "~/context/Locale";
import { getDeviceTrackingParams } from "./deregistration";
import type { CardanoUndelegationFlowParamList, FlowKind } from "./types";

type Props = StackNavigatorProps<
  CardanoUndelegationFlowParamList,
  ScreenName.CardanoUndelegationSummary
>;

export function usePrepareSummaryViewModel(
  account: CardanoAccount,
  preparation: UndelegationPreparation,
  kind: FlowKind,
) {
  const { locale } = useLocale();
  const navigation = useNavigation<Props["navigation"]>();
  const { replaceUnknownVote } = useRoute<Props["route"]>().params;
  const isFocused = useIsFocused();
  const unit = useAccountUnit(account);
  const bridge = useAccountBridge<Transaction>(account);

  const {
    transaction,
    status,
    account: reviewedAccount,
    bridgeError,
    bridgePending,
    updateAccount,
    updateTransaction,
  } = useBridgeTransaction<Transaction>(bridge, () => ({
    account,
    transaction: bridge.updateTransaction(bridge.createTransaction(account), {
      mode: "voteDelegate",
      voteTarget: { type: "abstain" },
    }),
  }));

  const [wasLeft, setWasLeft] = useState(false);

  // Not behind the next screens: the broadcast adds a pending operation, which would only fail there.
  useEffect(() => {
    if (!isFocused) {
      setWasLeft(true);
      return;
    }
    if (!wasLeft && reviewedAccount === account) return;

    setWasLeft(false);
    updateAccount(account);
    updateTransaction(tx => ({ ...tx, protocolParams: undefined }));
  }, [account, isFocused, reviewedAccount, updateAccount, updateTransaction, wasLeft]);

  const isUpToDate = !wasLeft && !bridgePending && reviewedAccount === account;
  const error = bridgeError ?? (isUpToDate ? Object.values(status.errors)[0] : undefined);
  // The low-balance block speaks about unstaking.
  const isMissingFunds = kind !== "claimRewards" && error?.name === "CardanoNotEnoughFunds";
  const isPending = preparation === "pending";
  const canContinue = isUpToDate && !!transaction && !error && canPrepareUndelegation(preparation);

  const onContinue = useCallback(() => {
    if (!canContinue || !transaction) return;
    navigation.navigate(ScreenName.CardanoUndelegationSelectDevice, {
      accountId: account.id,
      kind,
      replaceUnknownVote,
      transaction,
      status,
      ...getDeviceTrackingParams(kind, true),
    });
  }, [account.id, canContinue, kind, navigation, replaceUnknownVote, status, transaction]);

  return {
    fee:
      isUpToDate && !error
        ? formatCurrencyUnit(unit, status.estimatedFees, {
            showCode: true,
            disableRounding: true,
            locale,
          })
        : undefined,
    isPending,
    isVoteNotSynced: preparation === "voteNotSynced",
    isMissingFunds,
    error: isMissingFunds || isPending ? undefined : error,
    isLoading: !isUpToDate && !error && !isPending,
    canContinue,
    onContinue,
  };
}
