import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { track } from "@shared/analytics";
import { SEND_FLOW_STEP, type SendFlowStep } from "@ledgerhq/live-common/flows/send/types";
import type {
  FeePaymentLabels,
  FeePaymentOption,
} from "@ledgerhq/live-common/flows/send/sponsored/types";
import { useFeePaymentOptions } from "@ledgerhq/live-common/flows/send/sponsored/useFeePaymentOptions";
import { getMainAccount } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { useSelector } from "LLD/hooks/redux";
import { localeSelector } from "~/renderer/reducers/settings";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";
import { urls } from "~/config/urls";
import { useFlowWizard } from "LLD/features/FlowWizard/FlowWizardContext";
import { useSendFlowData } from "../../../context/SendFlowContext";
import { useSponsoredSend } from "../../../context/SponsoredSendContext";
import { useSendFlowTracking } from "../../../context/SendFlowTrackingContext";
import { useSendFlowTrackingProperties } from "../../../hooks/useSendFlowTrackingProperties";
import { useSponsoredShortfallMessage } from "../../../hooks/useSponsoredShortfallMessage";
import { getSendFlowTrackingPage } from "../../../utils/contactTracking";
import type { FeeResourceLabels } from "../types";

export type FeePaymentViewModel = Readonly<{
  options: readonly FeePaymentOption[];
  resourceLabels: FeeResourceLabels;
  /** Null with no sponsored option left. */
  disclaimer: string | null;
  learnMoreLabel: string;
  learnMoreUrl: string;
  onLearnMore: () => void;
  confirmLabel: string;
  confirmDisabled: boolean;
  onSelect: (id: string) => void;
  onConfirm: () => void;
}>;

export function useFeePaymentViewModel(): FeePaymentViewModel {
  const { t } = useTranslation();
  const locale = useSelector(localeSelector);
  const { navigation } = useFlowWizard<SendFlowStep>();
  const { state } = useSendFlowData();
  const { providerName, selectedFeeOptionId, offers, shortfalls, feeOptionAmounts, selectOption } =
    useSponsoredSend();
  const { account, parentAccount } = state.account;
  const currency = account ? getMainAccount(account, parentAccount).currency : undefined;
  const nativeTicker = currency?.ticker ?? "";
  const sendFlowTrackingProperties = useSendFlowTrackingProperties();
  const { flowSessionId } = useSendFlowTracking();

  const shortfallMessage = useSponsoredShortfallMessage();
  const labels: FeePaymentLabels = useMemo(
    () => ({
      sponsored: t("newSendFlow.feePayment.sponsored", { provider: providerName }),
      sponsoredPaidIn: ticker => t("newSendFlow.feePayment.paidIn", { currency: ticker }),
      regular: t("newSendFlow.feePayment.regular"),
      regularPaidIn: t("newSendFlow.feePayment.paidIn", { currency: nativeTicker }),
      shortfall: shortfallMessage,
      quoteUnavailable: t("newSendFlow.feePayment.quoteUnavailable"),
    }),
    [t, providerName, nativeTicker, shortfallMessage],
  );
  const { options, pendingId, confirmDisabled, onSelect, confirm, disclaimerTicker } =
    useFeePaymentOptions({
      selectedFeeOptionId,
      offers,
      shortfalls,
      feeOptionAmounts,
      selectOption,
      labels,
      currency,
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
    navigation.goToPreviousStep();
  }, [pendingId, flowSessionId, sendFlowTrackingProperties, confirm, navigation]);

  const learnMoreUrl = useLocalizedUrl(urls.gasSponsorship);
  const onLearnMore = useCallback(() => {
    if (learnMoreUrl) openURL(learnMoreUrl);
  }, [learnMoreUrl]);

  return {
    options,
    resourceLabels: {
      bandwidth: {
        label: t("newSendFlow.feePayment.bandwidth"),
        description: t("newSendFlow.feePayment.bandwidthDescription"),
      },
      energy: {
        label: t("newSendFlow.feePayment.energy"),
        description: t("newSendFlow.feePayment.energyDescription"),
      },
    },
    disclaimer: disclaimerTicker
      ? t("newSendFlow.feePayment.subtitle", { provider: providerName })
      : null,
    learnMoreLabel: t("common.learnMore"),
    learnMoreUrl,
    onLearnMore,
    confirmLabel: t("newSendFlow.feePayment.confirm"),
    confirmDisabled,
    onSelect,
    onConfirm,
  };
}
