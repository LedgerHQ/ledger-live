import { trackPage, track } from "@shared/analytics";
import { useCallback, useEffect, useMemo } from "react";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSendFlowActions, useSendFlowData } from "../../../context/SendFlowContext";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import type {
  SendFlowTransactionActions,
  SendFlowUiConfig,
} from "@ledgerhq/live-common/flows/send/types";
import { ScreenName } from "~/const";
import { getSendSuccessScreenName } from "../../../utils/getSendSuccessScreenName";
import type { SendFlowNavigationProp } from "../../../types";
import { useSendSignature } from "../../../context/SendSignatureContext";
import { useSponsoredSend } from "../../../context/SponsoredSendContext";
import { useSendFlowTrackingProperties } from "../../../hooks/useSendFlowTrackingProperties";
import { useSendFlowTracking } from "../../../context/SendFlowTrackingContext";
import { getActiveWarningsTrackingProperties } from "../../../utils/tracking";
import { getActiveWarningIds } from "../../../utils/messageTracking";
import { useSendAmountDisplayMode } from "@ledgerhq/live-common/flows/send/amount/SendAmountDisplayModeContext";
import { isOfferLive } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeQuote";

type AmountScreenViewModelBase = Readonly<{
  onReview: () => void;
  onGetFunds: () => void;
  onSelectCoinControl: () => void;
  onSelectCustomFees: () => void;
}>;

export type AmountScreenViewModel =
  | (AmountScreenViewModelBase & { ready: false })
  | (AmountScreenViewModelBase &
      Readonly<{
        ready: true;
        account: AccountLike;
        parentAccount: Account | null;
        transaction: Transaction;
        status: TransactionStatus;
        bridgePending: boolean;
        bridgeError: Error | null;
        uiConfig: SendFlowUiConfig;
        transactionActions: SendFlowTransactionActions;
      }>);

export function useAmountScreen(): AmountScreenViewModel {
  const { state, uiConfig, source } = useSendFlowData();
  const { transaction: transactionActions, close } = useSendFlowActions();
  const navigation = useNavigation<SendFlowNavigationProp>();
  const { startSigning } = useSendSignature();
  const { flowSessionId, recipientType } = useSendFlowTracking();
  const sendFlowTrackingProperties = useSendFlowTrackingProperties();
  const {
    reviewReady: sponsoredReviewReady,
    sponsoredSelected,
    sponsoredCommitted,
    committedOffer,
    approvedOffer,
    actions: sponsoredActions,
    setAmountFocused,
  } = useSponsoredSend();

  useFocusEffect(
    useCallback(() => {
      setAmountFocused(true);
      return () => setAmountFocused(false);
    }, [setAmountFocused]),
  );

  const { account, parentAccount } = state.account;
  const { bridgePending, bridgeError, status, transaction } = state.transaction;

  const onGetFunds = useCallback(() => {
    close();
  }, [close]);

  const trackingProperties = useMemo(
    () => ({
      ...sendFlowTrackingProperties,
      recipientType,
    }),
    [sendFlowTrackingProperties, recipientType],
  );

  useEffect(() => {
    void trackPage({ category: "Modal send - step amount", props: trackingProperties });
  }, [trackingProperties]);
  const { displayMode: inputMode } = useSendAmountDisplayMode();
  const activeWarningsTrackingProperties = useMemo(
    () => getActiveWarningsTrackingProperties(status ? getActiveWarningIds(status) : []),
    [status],
  );

  const onReview = useCallback(() => {
    // Wait: the rent screen would craft TX-A without an approved offer, or for a pick about to
    // revert. The clock is read again: the quote may have expired since the last render.
    const startsRent = sponsoredSelected && !sponsoredCommitted;
    if (!sponsoredReviewReady || (startsRent && !isOfferLive(committedOffer))) return;
    if (startsRent && approvedOffer) sponsoredActions.approveOffer(approvedOffer);
    track("button_clicked", {
      ...trackingProperties,
      button: "review",
      page: "step amount",
      input_mode: inputMode,
      flow_session_id: flowSessionId,
      ...activeWarningsTrackingProperties,
    });
    startSigning(() => navigation.navigate(getSendSuccessScreenName(source)));
  }, [
    activeWarningsTrackingProperties,
    flowSessionId,
    startSigning,
    navigation,
    trackingProperties,
    inputMode,
    source,
    sponsoredReviewReady,
    sponsoredSelected,
    sponsoredCommitted,
    committedOffer,
    approvedOffer,
    sponsoredActions,
  ]);

  const onSelectCoinControl = useCallback(() => {
    navigation.navigate(ScreenName.SendFlowCoinControl);
  }, [navigation]);

  const onSelectCustomFees = useCallback(() => {
    navigation.navigate(ScreenName.SendFlowCustomFees);
  }, [navigation]);

  if (!account || !transaction || !status || !uiConfig || !transactionActions) {
    return { ready: false, onReview, onGetFunds, onSelectCoinControl, onSelectCustomFees };
  }

  return {
    ready: true,
    account,
    parentAccount: parentAccount ?? null,
    transaction,
    status,
    bridgePending: bridgePending ?? false,
    bridgeError: bridgeError ?? null,
    uiConfig,
    transactionActions,
    onReview,
    onGetFunds,
    onSelectCoinControl,
    onSelectCustomFees,
  };
}
