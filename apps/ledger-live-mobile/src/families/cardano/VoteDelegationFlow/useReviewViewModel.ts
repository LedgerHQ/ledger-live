import { useCallback, useEffect, useState } from "react";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import invariant from "invariant";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/cardano/types";
import { track } from "@shared/analytics";
import { useAccountName } from "~/reducers/wallet";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { useLocale, useTranslation } from "~/context/Locale";
import { VOTE_DELEGATION_TRACKING } from "./analytics";
import type { CardanoVoteDelegationFlowParamList } from "./types";

type Props = StackNavigatorProps<
  CardanoVoteDelegationFlowParamList,
  ScreenName.CardanoVoteDelegationReview
>;

export function useReviewViewModel() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const navigation = useNavigation<Props["navigation"]>();
  const route = useRoute<Props["route"]>();
  const isFocused = useIsFocused();
  const { account } = useAccountScreen(route);
  invariant(account?.type === "Account", "a Cardano account is required");

  const { voteTarget, dRepName, hasAccountChanged = false } = route.params;
  const unit = useAccountUnit(account);
  const accountName = useAccountName(account);
  const bridge = useAccountBridge<Transaction>(account);

  const bridgeTransaction = useBridgeTransaction<Transaction>(bridge, () => ({
    account,
    transaction: bridge.updateTransaction(bridge.createTransaction(account), {
      mode: "voteDelegate",
      voteTarget,
    }),
  }));
  const { transaction, bridgeError, bridgePending, updateAccount, updateTransaction } =
    bridgeTransaction;
  const status = bridgeTransaction.status as TransactionStatus;
  const reviewedAccount = bridgeTransaction.account;

  const [wasLeft, setWasLeft] = useState(false);

  // Validates again on return and on account change, with fresh protocol parameters. Not behind the
  // next screens: the broadcast adds a pending operation, which would only fail there.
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

  const errors = [...(bridgeError ? [bridgeError] : []), ...Object.values(status.errors)];
  const warnings = Object.values(status.warnings);
  const isUpToDate = !wasLeft && !bridgePending && reviewedAccount === account;
  const canContinue =
    isUpToDate && !!transaction && errors.length === 0 && !status.warnings.voteTarget;

  const onContinue = useCallback(() => {
    if (!canContinue || !transaction) return;

    track("button_clicked2", {
      ...VOTE_DELEGATION_TRACKING,
      page: "Vote delegation review",
      button: "Continue",
    });
    navigation.navigate(ScreenName.CardanoVoteDelegationSelectDevice, {
      accountId: account.id,
      voteTarget,
      dRepName,
      transaction,
      status,
      analyticsPropertyFlow: VOTE_DELEGATION_TRACKING.flow,
      screenTrackingProperties: VOTE_DELEGATION_TRACKING,
    });
  }, [account.id, canContinue, dRepName, navigation, status, transaction, voteTarget]);

  const formatAmount = (amount: TransactionStatus["estimatedFees"]) =>
    formatCurrencyUnit(unit, amount, { showCode: true, disableRounding: true, locale });

  return {
    accountName,
    targetName:
      voteTarget.type === "drep"
        ? (dRepName ?? t("cardano.voteDelegation.flow.dRep.unnamed"))
        : t(`cardano.voteTarget.${voteTarget.type}`),
    dRepId: voteTarget.type === "drep" ? voteTarget.dRepId : undefined,
    fee: status.estimatedFees.gt(0) ? formatAmount(status.estimatedFees) : undefined,
    deposit: status.deposit ? formatAmount(status.deposit) : undefined,
    hasAccountChanged,
    errors,
    warnings,
    isLoading: !isUpToDate && errors.length === 0,
    canContinue,
    onContinue,
  };
}
