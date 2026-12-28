import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import type { Account, Operation, TokenAccount, AccountId } from "@ledgerhq/types-live";
import type BigNumber from "bignumber.js";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import type { SponsoredSendActions } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendOrchestration";
import { useSponsoredSendSession } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendSession";
import {
  useSponsoredFeeQuote,
  type SponsoredOffer,
} from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeQuote";
import { useApprovedSponsoredOffer } from "@ledgerhq/live-common/flows/send/sponsored/approvedOffer";
import type {
  SponsoredShortfall,
  SponsoredShortfalls,
} from "@ledgerhq/live-common/flows/send/sponsored/offerAffordability";
import { removePendingOperation } from "@ledgerhq/live-common/flows/send/sponsored/rentReservation";
import { useSponsoredSendFunnelTracking } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendFunnelTracking";
import {
  SPONSORED_PHASE,
  type ApprovedSponsoredOffer,
  type FeeOptionAmounts,
  type SponsoredState,
} from "@ledgerhq/live-common/flows/send/sponsored/types";
import type { SponsoredFeeQuote } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsored";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import { useSponsoredFeeSelection } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeSelection";
import { useFeeOptionPreselection } from "@ledgerhq/live-common/flows/send/sponsored/useFeeOptionPreselection";
import { useSponsoredFeeAmounts } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeAmounts";
import { useReestimateOnRentDelivery } from "@ledgerhq/live-common/flows/send/sponsored/useReestimateOnRentDelivery";
import { SEND_FLOW_STEP, type SendFlowStep } from "@ledgerhq/live-common/flows/send/types";
import { useFlowWizard } from "LLD/features/FlowWizard/FlowWizardContext";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";
import { counterValueCurrencySelector, localeSelector } from "~/renderer/reducers/settings";
import { useMaybeAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { useSendFlowData, useSendFlowActions } from "./SendFlowContext";
import { useSendFlowTracking } from "./SendFlowTrackingContext";
import { useSendFlowTrackingProperties } from "../hooks/useSendFlowTrackingProperties";
import type { SponsoredFeeAmounts } from "../types";

type SponsoredSendContextValue = Readonly<{
  state: SponsoredState;
  actions: SponsoredSendActions;
  mainAccount: Account | null;
  selectedFeeOptionId: string;
  sponsoredSelected: boolean;
  providerName: string;
  providerTermsUrl: string | null;
  waivesErrorKeys: readonly string[];
  waivesWarningKeys: readonly string[];
  /** The sponsored pick pays the native fee, so the status entries it waives don't apply. */
  waivesNativeFee: boolean;
  selectOption: (id: string) => void;
  selectStandard: () => void;
  /** Some sponsored option is offered. */
  available: boolean;
  /** Every sponsored option met for this send, withdrawn ones included, in list order. */
  offers: readonly SponsoredOffer[];
  /** The picked option's offer; null on Regular or once it is withdrawn. */
  committedOffer: SponsoredOffer | null;
  /** The committed offer as Review approves it; null until its quote is live for this transfer. */
  approvedOffer: ApprovedSponsoredOffer | null;
  feeOptionAmounts: FeeOptionAmounts | null;
  /** The option Regular is nudged towards, and what it saves; null when it claims none. */
  nudgeOfferId: string | null;
  nudgeSavingsFiatFormatted: string | null;
  /** The committed offer's quote. */
  quote: SponsoredFeeQuote | null;
  /** The committed offer next to Regular. */
  sponsoredFeeAmounts: SponsoredFeeAmounts | null;
  /** What the committed offer saves. */
  savingsFiatFormatted: string | null;
  /** The committed offer's fee asset ticker; empty on Regular. */
  feeCurrencyTicker: string;
  /** The sub-account the committed offer is paid from; null for a native fee or when the account
   * holds none. */
  feeTokenAccount: TokenAccount | null;
  /** Largest amount the fee token covers next to the rent; ≤ 0 when nothing fits, null until quoted. */
  sponsoredMaxAmount: BigNumber | null;
  /** What each sponsored option lacks for this send, by option id. */
  shortfalls: SponsoredShortfalls;
  /** What the sponsored pick lacks; null while it can be paid. */
  sponsoredShortfall: SponsoredShortfall | null;
  /** The sponsored pick has no current price to approve, and none is about to land. */
  sponsoredQuoteUnavailable: boolean;
  /** The transfer is being rebuilt, so the rent can't be crafted yet. */
  intentPending: boolean;
  /** A rent paid outside this flow isn't settled: the sponsored option stays off until it is. */
  rentArriving: boolean;
  /** The check is still out: the network fees row shows a spinner and stays closed. */
  eligibilityPending: boolean;
  /** The provider accepts this account, so a sponsored option can pay for the send. */
  sponsorshipAllowed: boolean;
}>;

const NO_WAIVED_KEYS: readonly string[] = [];

const SponsoredSendContext = createContext<SponsoredSendContextValue | null>(null);

export function SponsoredSendProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { state } = useSendFlowData();
  const { transaction: transactionActions } = useSendFlowActions();
  const account = state.account.account;
  const parentAccount = state.account.parentAccount;
  const transaction = state.transaction.transaction;
  const flagEnabled = useFeature("gasSponsorship")?.enabled === true;

  const reduxDispatch = useDispatch();
  const reservePendingOperation = useCallback(
    (mainAccountId: AccountId, op: Operation) => {
      reduxDispatch(
        updateAccountWithUpdater(mainAccountId, (acc: Account) => addPendingOperation(acc, op)),
      );
    },
    [reduxDispatch],
  );
  const releasePendingOperation = useCallback(
    (mainAccountId: AccountId, txId: string) => {
      reduxDispatch(
        updateAccountWithUpdater(mainAccountId, (acc: Account) =>
          removePendingOperation(acc, txId),
        ),
      );
    },
    [reduxDispatch],
  );

  const {
    mainAccount,
    seam,
    eligibility,
    intent,
    intentFailed,
    intentPending,
    state: sponsoredState,
    actions,
    rentArriving,
    rentDeliveredAt,
  } = useSponsoredSendSession({
    enabled: flagEnabled,
    account,
    parentAccount,
    transaction,
    reservePendingOperation,
    releasePendingOperation,
  });

  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const { available, offers, valueInFiat } = useSponsoredFeeQuote({
    mainAccount,
    // No seam, no offer: a second rent would pay twice for the energy that is on its way.
    seam: rentArriving ? null : seam,
    intent,
    eligibility,
    intentFailed,
    refresh: sponsoredState.phase === SPONSORED_PHASE.IDLE,
    counterValueCurrency,
  });

  // From the session's own seam: the quote's is nulled while a rent arrives, which would lift the lock mid-check.
  const eligibilityPending = seam != null && eligibility === "pending";
  const sponsorshipAllowed = eligibility === "allowed";

  const selection = useSponsoredFeeSelection({
    offers,
    phase: sponsoredState.phase,
    mainAccount,
    account,
    transaction,
    updateTransaction: transactionActions.updateTransaction,
  });
  const {
    selectedFeeOptionId,
    selectionOrigin,
    sponsoredSelected,
    committedOffer,
    selectStandard,
    shortfalls,
  } = selection;

  const { flowSessionId } = useSendFlowTracking();
  const sendFlowTrackingProperties = useSendFlowTrackingProperties();
  useSponsoredSendFunnelTracking({
    state: sponsoredState,
    provider: seam?.feeOptionId ?? null,
    feeOption: selectedFeeOptionId,
    feeOptionOrigin: selectionOrigin,
    fiatCurrency: counterValueCurrency,
    flowSessionId,
    properties: sendFlowTrackingProperties,
    track,
  });

  // Signature is its own step here, so being on Amount also means not signing.
  const { currentStep } = useFlowWizard<SendFlowStep>();
  const onAmountStep = currentStep === SEND_FLOW_STEP.AMOUNT;
  useReestimateOnRentDelivery({
    deliveredAt: rentDeliveredAt,
    active: onAmountStep,
    updateTransaction: transactionActions.updateTransaction,
  });

  const locale = useSelector(localeSelector);
  const nativeUnit = useMaybeAccountUnit(mainAccount);
  const feeAmounts = useSponsoredFeeAmounts({
    offers,
    shortfalls,
    valueInFiat,
    committedOfferId: committedOffer?.id ?? null,
    nativeUnit,
    fiatUnit: counterValueCurrency.units[0],
    shownRegularFee: state.transaction.status?.estimatedFees ?? null,
    locale,
  });

  useFeeOptionPreselection({
    active: onAmountStep && sponsoredState.phase === SPONSORED_PHASE.IDLE,
    offers,
    comparison: feeAmounts.comparison,
    mainAccount,
    selection,
  });

  const approvedOffer = useApprovedSponsoredOffer({
    offer: committedOffer,
    intent,
    comparison: feeAmounts.comparison,
    fiatCurrency: counterValueCurrency,
  });

  // IDLE only: once TX-A is paid, fee options drop to standard-only, and reverting would re-craft TX-C.
  // Not on the rent screen either: Review already runs on the pick. An expired pick stays: it is
  // approved again once its quote refreshes.
  const sponsoredSelectionStale =
    sponsoredState.phase === SPONSORED_PHASE.IDLE &&
    currentStep !== SEND_FLOW_STEP.SPONSORED_RENT_SIGNATURE &&
    sponsoredSelected &&
    (!flagEnabled || !committedOffer);
  useEffect(() => {
    if (sponsoredSelectionStale) selectStandard();
  }, [sponsoredSelectionStale, selectStandard]);

  const waivesNativeFee =
    sponsoredSelected && (sponsoredState.phase !== SPONSORED_PHASE.IDLE || committedOffer !== null);

  const providerName = seam?.providerName ?? "";
  const providerTermsUrl = seam?.providerTermsUrl ?? null;
  const waivesErrorKeys = seam?.waivesErrorKeys ?? NO_WAIVED_KEYS;
  const waivesWarningKeys = seam?.waivesWarningKeys ?? NO_WAIVED_KEYS;

  const value = useMemo(
    () => ({
      state: sponsoredState,
      actions,
      mainAccount,
      ...selection,
      ...feeAmounts,
      providerName,
      providerTermsUrl,
      waivesErrorKeys,
      waivesWarningKeys,
      waivesNativeFee,
      available,
      offers,
      approvedOffer,
      quote: committedOffer?.quote ?? null,
      feeCurrencyTicker: committedOffer?.feeAsset.unit?.code ?? "",
      feeTokenAccount: committedOffer?.feeTokenAccount ?? null,
      rentArriving,
      eligibilityPending,
      intentPending,
      sponsorshipAllowed,
    }),
    [
      sponsoredState,
      actions,
      mainAccount,
      selection,
      feeAmounts,
      providerName,
      providerTermsUrl,
      waivesErrorKeys,
      waivesWarningKeys,
      waivesNativeFee,
      available,
      offers,
      approvedOffer,
      committedOffer,
      rentArriving,
      eligibilityPending,
      intentPending,
      sponsorshipAllowed,
    ],
  );

  return <SponsoredSendContext.Provider value={value}>{children}</SponsoredSendContext.Provider>;
}

export function useSponsoredSend(): SponsoredSendContextValue {
  const context = useContext(SponsoredSendContext);
  if (!context) {
    throw new Error("useSponsoredSend must be used within a SponsoredSendProvider");
  }
  return context;
}
