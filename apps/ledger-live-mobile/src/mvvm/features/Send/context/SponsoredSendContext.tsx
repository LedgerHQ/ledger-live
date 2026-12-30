import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Account, Operation, TokenAccount, AccountId } from "@ledgerhq/types-live";
import type BigNumber from "bignumber.js";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import {
  SPONSORED_PHASE,
  type ApprovedSponsoredOffer,
  type FeeOptionAmounts,
  type SponsoredFeeAmounts,
  type SponsoredState,
} from "@ledgerhq/live-common/flows/send/sponsored/types";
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
import type { SponsoredSendActions } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendOrchestration";
import { useSponsoredSendSession } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendSession";
import { useFeeOptionPreselection } from "@ledgerhq/live-common/flows/send/sponsored/useFeeOptionPreselection";
import { useSponsoredFeeAmounts } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeAmounts";
import { useReestimateOnRentDelivery } from "@ledgerhq/live-common/flows/send/sponsored/useReestimateOnRentDelivery";
import { formatRentPayment } from "@ledgerhq/live-common/flows/send/sponsored/feeAsset";
import { useSponsoredFeeSelection } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeSelection";
import { useDispatch, useSelector } from "~/context/hooks";
import { useLocale } from "~/context/Locale";
import { updateAccountWithUpdater } from "~/actions/accounts";
import { counterValueCurrencySelector } from "~/reducers/settings";
import { useMaybeAccountUnit } from "LLM/hooks/useAccountUnit";
import { useSendFlowActions, useSendFlowData } from "./SendFlowContext";
import { useSendSignature } from "./SendSignatureContext";
import { useSendFlowTracking } from "./SendFlowTrackingContext";
import { useSendFlowTrackingProperties } from "../hooks/useSendFlowTrackingProperties";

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
  /** False while Review has to wait for the sponsored pick's approved offer. */
  reviewReady: boolean;
  /** Past IDLE on the sponsored pick: TX-A is under way or paid, so the pick outlives the live option. */
  sponsoredCommitted: boolean;
  /** The rent TX-A pays, shown for a committed pick in place of the live quote; null until crafted. */
  committedRentFee: string | null;
  /** The committed fee's asset ticker: the rent TX-A pays, else the committed offer's; empty on Regular. */
  feeCurrencyTicker: string;
  selectOption: (id: string) => void;
  selectStandard: () => void;
  /** Some sponsored option is offered. */
  available: boolean;
  eligibilityPending: boolean;
  /** The provider accepts this account, so a sponsored option can pay for the send. */
  sponsorshipAllowed: boolean;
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
  /** The committed offer next to Regular. */
  sponsoredFeeAmounts: SponsoredFeeAmounts | null;
  /** What the committed offer saves. */
  savingsFiatFormatted: string | null;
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
  rentArriving: boolean;
  setAmountFocused: (focused: boolean) => void;
  feePickerOpen: boolean;
  setFeePickerOpen: (open: boolean) => void;
}>;

const NO_WAIVED_KEYS: readonly string[] = [];

const SponsoredSendContext = createContext<SponsoredSendContextValue | null>(null);

export function SponsoredSendProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { state } = useSendFlowData();
  const { transaction: transactionActions } = useSendFlowActions();
  const { isSigning } = useSendSignature();
  const account = state.account.account;
  const parentAccount = state.account.parentAccount;
  const transaction = state.transaction.transaction;
  const flagEnabled = useFeature("gasSponsorship")?.enabled === true;

  const reduxDispatch = useDispatch();
  const reservePendingOperation = useCallback(
    (mainAccountId: AccountId, op: Operation) => {
      reduxDispatch(
        updateAccountWithUpdater({
          accountId: mainAccountId,
          updater: (acc: Account) => addPendingOperation(acc, op),
        }),
      );
    },
    [reduxDispatch],
  );
  const releasePendingOperation = useCallback(
    (mainAccountId: AccountId, txId: string) => {
      reduxDispatch(
        updateAccountWithUpdater({
          accountId: mainAccountId,
          updater: (acc: Account) => removePendingOperation(acc, txId),
        }),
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
  // From the session, not the quote: the quote sees no seam while a rent is arriving.
  const eligibilityPending = seam != null && eligibility === "pending";
  const sponsorshipAllowed = eligibility === "allowed";
  const seamForNewRent = rentArriving ? null : seam;
  const { available, offers, valueInFiat } = useSponsoredFeeQuote({
    mainAccount,
    seam: seamForNewRent,
    intent,
    eligibility,
    intentFailed,
    refresh: sponsoredState.phase === SPONSORED_PHASE.IDLE,
    counterValueCurrency,
  });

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
    resetSelection,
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

  const [amountFocused, setAmountFocused] = useState(false);
  const [feePickerOpen, setFeePickerOpen] = useState(false);
  const onAmountStep = amountFocused && !isSigning;
  useReestimateOnRentDelivery({
    deliveredAt: rentDeliveredAt,
    active: onAmountStep,
    updateTransaction: transactionActions.updateTransaction,
  });

  const { locale } = useLocale();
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
    active: onAmountStep && !feePickerOpen && sponsoredState.phase === SPONSORED_PHASE.IDLE,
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

  const phase = sponsoredState.phase;
  // IDLE only: once TX-A is paid, fee options drop to standard-only, and reverting would re-craft
  // TX-C. Not while signing either: Review already runs on the pick. An expired pick stays: it is
  // approved again once its quote refreshes.
  const sponsoredSelectionStale =
    phase === SPONSORED_PHASE.IDLE &&
    !isSigning &&
    sponsoredSelected &&
    (!flagEnabled || !committedOffer);
  useEffect(() => {
    if (sponsoredSelectionStale) selectStandard();
  }, [sponsoredSelectionStale, selectStandard]);

  // Once the transfer's overlay closes on DONE, the next Review is a new send, whose fee
  // option is pre-selected again.
  useEffect(() => {
    if (phase !== SPONSORED_PHASE.DONE || isSigning) return;
    actions.reset();
    resetSelection();
  }, [phase, isSigning, actions, resetSelection]);

  // Past IDLE, TX-A is under way or paid and Review only reopens TX-C: the live offer is moot.
  const committed = phase !== SPONSORED_PHASE.IDLE;
  const reviewReady = !sponsoredSelected || committed || approvedOffer !== null;
  const waivesNativeFee = sponsoredSelected && (committed || committedOffer !== null);
  // The live option and its quote can drop once the rented energy lands: show the rent TX-A pays.
  const sponsoredCommitted = sponsoredSelected && committed;
  const rentPayment = sponsoredState.rentPayment;
  const committedRentFee = useMemo(
    () => (sponsoredCommitted && rentPayment ? formatRentPayment(rentPayment, locale) : null),
    [sponsoredCommitted, rentPayment, locale],
  );
  const feeCurrencyTicker =
    rentPayment?.asset.unit?.code ?? committedOffer?.feeAsset.unit?.code ?? "";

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
      reviewReady,
      sponsoredCommitted,
      committedRentFee,
      feeCurrencyTicker,
      available,
      eligibilityPending,
      sponsorshipAllowed,
      offers,
      approvedOffer,
      feeTokenAccount: committedOffer?.feeTokenAccount ?? null,
      intentPending,
      rentArriving,
      setAmountFocused,
      feePickerOpen,
      setFeePickerOpen,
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
      reviewReady,
      sponsoredCommitted,
      committedRentFee,
      feeCurrencyTicker,
      available,
      eligibilityPending,
      sponsorshipAllowed,
      offers,
      approvedOffer,
      committedOffer,
      intentPending,
      rentArriving,
      feePickerOpen,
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

/** True while the sponsored fee is the pick, so Review runs TX-A before the transfer. */
export function useIsSponsoredSelected(): boolean {
  return useSponsoredSend().sponsoredSelected;
}
