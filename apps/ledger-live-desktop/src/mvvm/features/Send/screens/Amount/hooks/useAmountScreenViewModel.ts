import { useCallback, useMemo } from "react";
import BigNumber from "bignumber.js";
import { useTranslation } from "react-i18next";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import { getAccountCurrency } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { sendFeatures } from "@ledgerhq/live-common/bridge/descriptor/send/features";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import type {
  SendFlowTransactionActions,
  SendFlowUiConfig,
} from "@ledgerhq/live-common/flows/send/types";
import { SEND_FLOW_STEP } from "@ledgerhq/live-common/flows/send/types";
import { useSendFlowAmountReviewCore } from "@ledgerhq/live-common/flows/send/hooks/useSendFlowAmountReviewCore";
import { getSelectedBalanceTypeBalance } from "@ledgerhq/live-send";
import type { AmountScreenViewModel } from "../types";
import { useFlowWizard } from "LLD/features/FlowWizard/FlowWizardContext";
import { useAmountInput } from "./useAmountInput";
import { useQuickActions } from "./useQuickActions";
import { useInitialTransactionPreparation } from "../../../hooks/useInitialTransactionPreparation";
import { useAmountScreenMessage } from "./useAmountScreenMessage";
import { useNetworkFees } from "../../../hooks/useNetworkFees";
import { track } from "@shared/analytics";
import { useSendFlowTrackingProperties } from "../../../hooks/useSendFlowTrackingProperties";
import { useSponsoredSend } from "../../../context/SponsoredSendContext";
import { withoutWaivedStatus } from "@ledgerhq/live-common/flows/send/sponsored/waivedStatus";
import { FEE_PLACEHOLDER } from "LLD/features/Send/constants";
import type { SponsoredFeeAmounts } from "LLD/features/Send/types";

const PENDING_SPONSORED_FEE: SponsoredFeeAmounts["sponsored"] = {
  value: FEE_PLACEHOLDER,
  secondaryValue: null,
  originalValue: null,
};

type UseAmountScreenViewModelParams = Readonly<{
  account: AccountLike;
  parentAccount: Account | null;
  transaction: Transaction;
  status: TransactionStatus;
  bridgePending: boolean;
  bridgeError: Error | null;
  uiConfig: SendFlowUiConfig;
  transactionActions: SendFlowTransactionActions;
  onSelectCoinControl: () => void;
}>;

export function useAmountScreenViewModel({
  account,
  parentAccount,
  transaction,
  status,
  bridgePending,
  bridgeError: _bridgeError,
  uiConfig,
  transactionActions,
  onSelectCoinControl,
}: UseAmountScreenViewModelParams): AmountScreenViewModel {
  const { t } = useTranslation();
  const { navigation } = useFlowWizard();
  const {
    sponsoredSelected,
    providerName,
    waivesErrorKeys,
    waivesWarningKeys,
    available,
    offers,
    committedOffer,
    approvedOffer,
    nudgeOfferId,
    nudgeSavingsFiatFormatted,
    sponsoredFeeAmounts,
    savingsFiatFormatted,
    feeCurrencyTicker,
    feeTokenAccount,
    sponsoredUnaffordable,
    sponsoredQuoteUnavailable,
    rentArriving,
    eligibilityPending,
  } = useSponsoredSend();

  const sendFlowTrackingProperties = useSendFlowTrackingProperties();

  const sponsoredCoversNativeFee = sponsoredSelected && !!committedOffer?.quote;
  const statusWithoutWaived = useMemo(
    () =>
      sponsoredCoversNativeFee
        ? withoutWaivedStatus(status, waivesErrorKeys, waivesWarningKeys)
        : status,
    [sponsoredCoversNativeFee, waivesErrorKeys, waivesWarningKeys, status],
  );

  const amountReviewCore = useSendFlowAmountReviewCore({
    account,
    parentAccount,
    transaction,
    status: statusWithoutWaived,
    bridgePending,
    transactionActions,
    labels: {
      reviewCta: t("newSendFlow.reviewCta"),
      getCtaLabel: (currency: string) => t("newSendFlow.getCta", { currency }),
    },
  });

  const {
    mainAccount,
    updateTransactionWithPatch,
    maxAvailable,
    reviewLabel,
    reviewShowIcon,
    reviewDisabled,
    amountComputationPending,
    hasInsufficientFundsError,
    showGetFundsCta,
    shouldPrepare,
  } = amountReviewCore;

  const amountInput = useAmountInput({
    account,
    parentAccount,
    transaction,
    status,
    onUpdateTransaction: updateTransactionWithPatch,
  });

  useInitialTransactionPreparation({
    shouldPrepare,
    mainAccountId: mainAccount.id,
    recipientAddress: transaction.recipient ?? "",
    bridgePending,
    updateTransactionWithPatch: () => updateTransactionWithPatch({}),
  });

  const quickActionsAvailableBalance = useMemo(() => {
    // Coins drawing from several pools (ex: Zcash transparent vs shielded) spend only the
    // pool picked on the balance-type step, so the ratios apply to it and not to the
    // account total, which sums pools the transaction cannot touch.
    const selectedPoolBalance = getSelectedBalanceTypeBalance(account, transaction);
    if (selectedPoolBalance) return selectedPoolBalance;
    const spendable = "spendableBalance" in account ? account.spendableBalance : undefined;
    const balance = "balance" in account ? account.balance : new BigNumber(0);
    return spendable ?? balance ?? new BigNumber(0);
  }, [account, transaction]);

  const setAmountFromRatio = useCallback(
    (nextAmount: BigNumber) => {
      if (maxAvailable.lte(0)) return;
      amountInput.cancelPendingUpdates();
      const safeAmount = BigNumber.max(nextAmount, 0);
      amountInput.updateBothInputs(safeAmount);
      updateTransactionWithPatch({
        amount: safeAmount,
        useAllAmount: false,
      });
    },
    [amountInput, maxAvailable, updateTransactionWithPatch],
  );

  const handleSelectMax = useCallback(() => {
    amountInput.cancelPendingUpdates();
    updateTransactionWithPatch({
      useAllAmount: true,
      amount: new BigNumber(0),
    });
  }, [updateTransactionWithPatch, amountInput]);

  const quickActions = useQuickActions({
    account,
    parentAccount,
    transaction,
    availableBalance: quickActionsAvailableBalance,
    onSetAmountFromRatio: setAmountFromRatio,
    onSelectMax: handleSelectMax,
  });

  const { amountMessage, isAmountInputDisabled } = useAmountScreenMessage({
    status: statusWithoutWaived,
    hasRawAmount: amountReviewCore.hasRawAmount,
  });

  const onOpenCustomFees = useCallback(() => {
    track("button_clicked", {
      button: "fee custom",
      page: "step amount",
      ...sendFlowTrackingProperties,
    });
    navigation.goToStep(SEND_FLOW_STEP.CUSTOM_FEES);
  }, [navigation, sendFlowTrackingProperties]);

  const onOpenFeePayment = useCallback(() => {
    navigation.goToStep(SEND_FLOW_STEP.FEE_PAYMENT);
  }, [navigation]);
  const payInTicker = useMemo(() => {
    const payInOffer =
      offers.find(offer => offer.id === nudgeOfferId) ??
      offers.find(offer => offer.state !== "withdrawn");
    return payInOffer?.feeAsset.unit?.code ?? "";
  }, [offers, nudgeOfferId]);
  const sponsoredNudge = useMemo(() => {
    let label: string | null;
    if (sponsoredSelected) {
      label = savingsFiatFormatted
        ? t("newSendFlow.feePayment.saved", { provider: providerName })
        : null;
    } else if (nudgeSavingsFiatFormatted) {
      label = t("newSendFlow.feePayment.nudge", {
        amount: nudgeSavingsFiatFormatted,
        provider: providerName,
      });
    } else {
      // Offered even without a saving: paying in the fee asset can be what makes the send possible.
      label = t("newSendFlow.feePayment.payIn", { feeCurrency: payInTicker });
    }
    return {
      available,
      selected: sponsoredSelected,
      label,
      onOpen: onOpenFeePayment,
    };
  }, [
    available,
    sponsoredSelected,
    providerName,
    payInTicker,
    savingsFiatFormatted,
    nudgeSavingsFiatFormatted,
    onOpenFeePayment,
    t,
  ]);

  const sponsoredFeeIcon = useMemo(() => {
    if (feeTokenAccount) {
      return { ledgerId: feeTokenAccount.token.id, ticker: feeTokenAccount.token.ticker };
    }
    return committedOffer?.feeAsset.type === "native"
      ? { ledgerId: mainAccount.currency.id, ticker: mainAccount.currency.ticker }
      : null;
  }, [feeTokenAccount, committedOffer, mainAccount]);

  // While the quote reloads, falling back to the standard estimate would misstate the chosen fee.
  const sponsoredFee = useMemo(
    () =>
      sponsoredSelected && committedOffer
        ? {
            ...(sponsoredFeeAmounts?.sponsored ?? PENDING_SPONSORED_FEE),
            feeAsset: sponsoredFeeIcon,
            description: t("newSendFlow.feePayment.disclaimer", {
              feeCurrency: feeCurrencyTicker,
              provider: providerName,
            }),
          }
        : null,
    [
      sponsoredSelected,
      committedOffer,
      sponsoredFeeAmounts,
      sponsoredFeeIcon,
      feeCurrencyTicker,
      providerName,
      t,
    ],
  );

  const networkFees = useNetworkFees({
    account,
    parentAccount,
    transaction,
    status,
    uiConfig,
    transactionActions,
    onSelectCustomFees: onOpenCustomFees,
    onSelectCoinControl,
  });

  const trackedFeeSelectorOptions = useMemo(
    () =>
      networkFees.feeSelector.options.map(option => {
        // Only preset/default strategy picks were tracked here previously (the "fee <id>"
        // button event); custom/coinControl already carry their own tracking (onOpenCustomFees)
        // or never had tracking (onSelectCoinControl) — preserve that exactly.
        if (option.kind !== "preset" && option.kind !== "default") return option;
        return {
          ...option,
          onSelect: () => {
            track("button_clicked", {
              button: `fee ${option.id}`,
              page: "step amount",
              ...sendFlowTrackingProperties,
            });
            option.onSelect();
          },
        };
      }),
    [networkFees.feeSelector.options, sendFlowTrackingProperties],
  );

  const trackedQuickActions = useMemo(
    () =>
      quickActions.map(action => ({
        ...action,
        onClick: () => {
          if (!action.active) {
            track("button_clicked", {
              button: action.id,
              page: "step amount",
              ...sendFlowTrackingProperties,
            });
          }
          action.onClick();
        },
      })),
    [quickActions, sendFlowTrackingProperties],
  );

  // A committed offer not yet approved is loading or expired: Review waits for its quote or another
  // pick. Insufficient funds leaves nothing to wait for (Get funds, or a disabled Review), so only a
  // sendable Review waits.
  const sponsoredReviewNotReady =
    !hasInsufficientFundsError && sponsoredSelected && !!committedOffer && !approvedOffer;

  // Review would approve the offer for the previous amount.
  const sponsoredAmountPending = sponsoredSelected && amountInput.updatePending;

  let sponsoredFeeError: string | null = null;
  if (sponsoredReviewNotReady && sponsoredQuoteUnavailable) {
    sponsoredFeeError = t("newSendFlow.feePayment.quoteUnavailable");
  } else if (sponsoredUnaffordable) {
    sponsoredFeeError = t("newSendFlow.feePayment.insufficientFunds", {
      feeCurrency: feeCurrencyTicker,
      provider: providerName,
    });
  }

  const rentChangesFee = sendFeatures.rentChangesFee(getAccountCurrency(account));

  return {
    amountValue: amountInput.amountValue,
    amountInputMaxDecimalLength: amountInput.amountInputMaxDecimalLength,
    currencyText: amountInput.currencyText,
    currencyPosition: amountInput.currencyPosition,
    isInputDisabled: isAmountInputDisabled,
    onAmountChange: amountInput.onAmountChange,
    onToggleInputMode: amountInput.onToggleInputMode,
    toggleLabel: t("newSendFlow.switchInputMode"),
    isFiatModeAvailable: amountInput.isFiatModeAvailable,
    secondaryValue: amountInput.secondaryValue,
    inputMode: amountInput.inputMode,
    quickActions: trackedQuickActions,
    showQuickActions: quickActionsAvailableBalance.gt(0),
    amountMessage,
    reviewLabel,
    reviewShowIcon,
    // An insufficient amount turns Review into Get funds when Buy is available, which stays pressable.
    reviewDisabled:
      reviewDisabled ||
      ((sponsoredUnaffordable || sponsoredAmountPending) && !showGetFundsCta) ||
      sponsoredReviewNotReady,
    sponsoredFeeError,
    sponsoredRentNotice:
      rentArriving && rentChangesFee ? t("newSendFlow.feePayment.rentArriving") : null,
    reviewLoading:
      amountComputationPending || (sponsoredReviewNotReady && !sponsoredQuoteUnavailable),
    ...networkFees,
    feeSelector: {
      ...networkFees.feeSelector,
      options: trackedFeeSelectorOptions,
    },
    feesPending: eligibilityPending,
    sponsoredNudge,
    sponsoredFee,
  };
}
