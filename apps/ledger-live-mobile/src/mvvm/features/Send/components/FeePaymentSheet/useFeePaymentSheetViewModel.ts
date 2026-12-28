import { useCallback, useMemo } from "react";
import { Linking } from "react-native";
import { track } from "@shared/analytics";
import { SEND_FLOW_STEP } from "@ledgerhq/live-common/flows/send/types";
import type { FeePaymentLabels } from "@ledgerhq/live-common/flows/send/sponsored/types";
import { useFeePaymentOptions } from "@ledgerhq/live-common/flows/send/sponsored/useFeePaymentOptions";
import { useLocale, useTranslation } from "~/context/Locale";
import { useLocalizedUrl } from "LLM/hooks/useLocalizedUrls";
import { urls } from "~/utils/urls";
import { useSponsoredSend } from "../../context/SponsoredSendContext";
import { useSendFlowData } from "../../context/SendFlowContext";
import { useSendFlowTracking } from "../../context/SendFlowTrackingContext";
import { useSendFlowTrackingProperties } from "../../hooks/useSendFlowTrackingProperties";
import { useSponsoredShortfallMessage } from "../../hooks/useSponsoredShortfallMessage";
import { getSendFlowTrackingPage } from "../../utils/contactTracking";
import type { FeePaymentSheetViewModel } from "./types";

export function useFeePaymentSheetViewModel({
  onDone,
}: Readonly<{ onDone: () => void }>): FeePaymentSheetViewModel {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { state } = useSendFlowData();
  const {
    mainAccount,
    providerName,
    selectedFeeOptionId,
    offers,
    shortfalls,
    feeOptionAmounts,
    selectOption,
  } = useSponsoredSend();
  const sendFlowTrackingProperties = useSendFlowTrackingProperties();
  const { flowSessionId } = useSendFlowTracking();

  const nativeTicker = mainAccount?.currency.ticker ?? "";
  const shortfallMessage = useSponsoredShortfallMessage();
  const labels: FeePaymentLabels = useMemo(
    () => ({
      sponsored: t("send.newSendFlow.feePayment.sponsored", { provider: providerName }),
      sponsoredPaidIn: ticker => t("send.newSendFlow.feePayment.paidIn", { currency: ticker }),
      regular: t("send.newSendFlow.feePayment.regular"),
      regularPaidIn: t("send.newSendFlow.feePayment.paidIn", { currency: nativeTicker }),
      shortfall: shortfallMessage,
      quoteUnavailable: t("send.newSendFlow.feePayment.quoteUnavailable"),
    }),
    [t, providerName, nativeTicker, shortfallMessage],
  );
  const { options, pendingId, confirmDisabled, onSelect, confirm, reset, disclaimerTicker } =
    useFeePaymentOptions({
      selectedFeeOptionId,
      offers,
      shortfalls,
      feeOptionAmounts,
      selectOption,
      labels,
      currency: mainAccount?.currency,
      transaction: state.transaction.transaction,
      locale,
    });

  const onConfirm = useCallback(() => {
    if (!confirm()) return;
    track("button_clicked", {
      button: "confirm",
      page: getSendFlowTrackingPage(SEND_FLOW_STEP.FEE_PAYMENT),
      fee_option: pendingId,
      flow_session_id: flowSessionId,
      ...sendFlowTrackingProperties,
    });
    onDone();
  }, [pendingId, flowSessionId, sendFlowTrackingProperties, confirm, onDone]);

  const learnMoreUrl = useLocalizedUrl(urls.gasSponsorship);
  const onLearnMore = useCallback(() => {
    if (learnMoreUrl) Linking.openURL(learnMoreUrl);
  }, [learnMoreUrl]);

  return {
    title: t("send.newSendFlow.feePayment.title"),
    disclaimer: disclaimerTicker
      ? t("send.newSendFlow.feePayment.subtitle", { provider: providerName })
      : null,
    learnMoreLabel: t("common.learnMore"),
    onLearnMore,
    options,
    resourceLabels: {
      bandwidth: {
        label: t("send.newSendFlow.feePayment.bandwidth"),
        description: t("send.newSendFlow.feePayment.bandwidthDescription"),
      },
      energy: {
        label: t("send.newSendFlow.feePayment.energy"),
        description: t("send.newSendFlow.feePayment.energyDescription"),
      },
    },
    confirmLabel: t("send.newSendFlow.feePayment.confirm"),
    confirmDisabled,
    onSelect,
    onConfirm,
    onDismiss: reset,
  };
}
