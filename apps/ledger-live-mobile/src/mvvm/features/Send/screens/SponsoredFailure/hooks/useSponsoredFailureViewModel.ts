import { useCallback } from "react";
import { track } from "@shared/analytics";
import {
  SPONSORED_FAILURE_MESSAGE,
  SPONSORED_RETRY,
  formatSponsoredOfferedFee,
  getRefusedOrderShortfall,
  getSponsoredFailureFeeTicker,
  getSponsoredFailureMessage,
  getSponsoredFailureTxId,
  getSponsoredRentPaymentTxId,
  getSponsoredRetry,
  getSponsoredRetryShortfall,
  type SponsoredFailureShortfall,
} from "@ledgerhq/live-common/flows/send/sponsored/failure";
import { useSelector } from "~/context/hooks";
import { useTranslation } from "~/context/Locale";
import { localeSelector } from "~/reducers/settings";
import { useSendFlowActions, useSendFlowData } from "../../../context/SendFlowContext";
import { SEND_FLOW_STEP } from "@ledgerhq/live-common/flows/send/types";
import { useSendSignature } from "../../../context/SendSignatureContext";
import { useSponsoredSend } from "../../../context/SponsoredSendContext";
import { useSendFlowTracking } from "../../../context/SendFlowTrackingContext";
import { useSendFlowTrackingProperties } from "../../../hooks/useSendFlowTrackingProperties";
import { useSponsoredShortfallMessage } from "../../../hooks/useSponsoredShortfallMessage";
import { getSendFlowTrackingPage } from "../../../utils/contactTracking";

export type SponsoredFailureViewModel = Readonly<{
  message: string | null;
  /** Why retrying is blocked; null when it isn't. */
  retryBlockedMessage: string | null;
  retryLabel: string;
  retryDisabled: boolean;
  cancelLabel: string;
  onRetry: () => void;
  onCancel: () => void;
}>;

/** actions.retry() re-enters the right phase and the overlay hosts render it. Starting again goes
 * back to IDLE, where an open overlay would order right away: it closes on the Amount screen. */
export function useSponsoredFailureViewModel(): SponsoredFailureViewModel {
  const { t } = useTranslation();
  const locale = useSelector(localeSelector);
  const { state: flowState } = useSendFlowData();
  const { close, operation, status } = useSendFlowActions();
  const { stopSigning } = useSendSignature();
  const { state, actions, mainAccount, providerName, feeCurrencyTicker } = useSponsoredSend();
  const sendFlowTrackingProperties = useSendFlowTrackingProperties();
  const { flowSessionId } = useSendFlowTracking();
  const failureKind = state.failureKind;
  const trackClick = useCallback(
    (button: "retry" | "cancel") =>
      track("button_clicked", {
        button,
        page: getSendFlowTrackingPage(SEND_FLOW_STEP.SPONSORED_FAILURE),
        failure_kind: failureKind,
        flow_session_id: flowSessionId,
        ...sendFlowTrackingProperties,
      }),
    [failureKind, flowSessionId, sendFlowTrackingProperties],
  );
  const onCancel = useCallback(() => {
    trackClick("cancel");
    close();
  }, [trackClick, close]);

  const account = flowState.account.account;
  const retryShortfall = getSponsoredRetryShortfall({
    state,
    mainAccount,
    account,
    transaction: flowState.transaction.transaction,
  });
  const retryDisabled = retryShortfall !== null;
  const retry = getSponsoredRetry(state);

  // A failed TX-C leaves the flow status on ERROR; clear it before signing again.
  const onRetry = useCallback(() => {
    if (retryDisabled) return;
    trackClick("retry");
    operation.onRetry();
    status.resetStatus();
    actions.retry();
    if (retry === SPONSORED_RETRY.START_AGAIN) stopSigning();
  }, [retryDisabled, retry, trackClick, actions, operation, status, stopSigning]);

  const shortfallMessage = useSponsoredShortfallMessage();
  const failureFeeTicker = getSponsoredFailureFeeTicker(state, feeCurrencyTicker);
  const sentTicker = account?.type === "TokenAccount" ? account.token.ticker : "";
  const shortfallText = (shortfall: SponsoredFailureShortfall) =>
    shortfallMessage(shortfall, shortfall === "sentToken" ? sentTicker : failureFeeTicker);
  const failureMessage = getSponsoredFailureMessage(state);
  const txId = getSponsoredFailureTxId(state);
  const paymentTxId = getSponsoredRentPaymentTxId(state);
  let message: string | null = null;
  if (failureMessage === SPONSORED_FAILURE_MESSAGE.INSUFFICIENT_FUNDS) {
    message = shortfallText(getRefusedOrderShortfall(state));
  } else if (failureMessage) {
    message = t(`send.newSendFlow.sponsoredFailure.${failureMessage}`, {
      provider: providerName,
      txidSuffix: txId ? ` (${txId})` : "",
      paymentTxidSuffix: paymentTxId ? ` (${paymentTxId})` : "",
      fee: formatSponsoredOfferedFee(state, locale),
      currency: flowState.account.currency?.ticker,
      nativeCurrency: mainAccount?.currency.ticker,
    });
  }

  const shortfallReason = retryShortfall ? shortfallText(retryShortfall) : null;

  return {
    message,
    retryBlockedMessage: shortfallReason === message ? null : shortfallReason,
    retryLabel: t(`send.newSendFlow.sponsoredFailure.${retry}`),
    retryDisabled,
    cancelLabel: t("send.newSendFlow.sponsoredFailure.cancel"),
    onRetry,
    onCancel,
  };
}
