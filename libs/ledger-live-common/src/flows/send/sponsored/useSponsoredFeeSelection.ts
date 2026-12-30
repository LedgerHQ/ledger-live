import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BigNumber from "bignumber.js";
import type { Account, AccountLike, AnyAccountId } from "@ledgerhq/types-live";
import type { Transaction } from "../../../generated/types";
import type { SendFlowTransactionActions } from "../types";
import { amountSent, sponsoredMaxAmount, tokenSpendableAfterPending } from "./feeAsset";
import {
  NO_SHORTFALLS,
  getSponsoredShortfall,
  type SponsoredShortfall,
  type SponsoredShortfalls,
} from "./offerAffordability";
import { STANDARD_FEE_OPTION_ID, SPONSORED_PHASE, type SponsoredPhase } from "./types";
import type { SponsoredOffer } from "./useSponsoredFeeQuote";

export { STANDARD_FEE_OPTION_ID };

export type FeeOptionOrigin = "default" | "user";

type UseSponsoredFeeSelectionParams = Readonly<{
  offers: readonly SponsoredOffer[];
  /** Past IDLE, TX-A's pending op has already taken the rent off the fee token. */
  phase: SponsoredPhase;
  mainAccount: Account | null;
  account: AccountLike | null;
  transaction: Transaction | null;
  updateTransaction: SendFlowTransactionActions["updateTransaction"];
}>;

export type SponsoredFeeSelection = Readonly<{
  selectedFeeOptionId: string;
  selectionOrigin: FeeOptionOrigin;
  sponsoredSelected: boolean;
  /** The committed sponsored option's offer; null on Regular or once the option is gone. */
  committedOffer: SponsoredOffer | null;
  selectOption: (id: string) => void;
  preselectOption: (id: string) => void;
  /** False while Max is about to snap, or a withdrawn option about to fall back to Regular. */
  selectionSettled: boolean;
  selectStandard: () => void;
  /** Drops a finished send's pick so the next send starts afresh; the sent amount stays as is. */
  resetSelection: () => void;
  /** Largest amount the committed offer's fee token covers next to its rent; ≤ 0 when nothing fits,
   * null until quoted or when the fee is paid in the native asset. */
  sponsoredMaxAmount: BigNumber | null;
  /** What each offer lacks for this send; empty once a rent is under way. */
  shortfalls: SponsoredShortfalls;
  /** What the committed offer lacks; null while it can be paid. */
  sponsoredShortfall: SponsoredShortfall | null;
  /** The committed offer has no current price to approve, and none is about to land. */
  sponsoredQuoteUnavailable: boolean;
}>;

/** The amount a sponsored option turned Max into. */
type SnappedMax = Readonly<{ accountId: AnyAccountId; amount: BigNumber }>;

const restoresMax = (tx: Transaction, snapped: SnappedMax | null): boolean =>
  snapped !== null && !tx.useAllAmount && tx.amount.eq(snapped.amount);

/** The amount a Max send snaps to on the committed offer, null when it doesn't snap. A rent paid in
 * the native asset leaves the sent token whole. */
function maxAmountFor(offer: SponsoredOffer | null, account: AccountLike | null): BigNumber | null {
  if (!offer || account?.type !== "TokenAccount") return null;
  if (offer.feeAsset.type === "native") return tokenSpendableAfterPending(account);
  const { feeTokenAccount, quote } = offer;
  if (!feeTokenAccount || !quote || account.id !== feeTokenAccount.id) return null;
  return sponsoredMaxAmount(feeTokenAccount, quote.value);
}

export function useSponsoredFeeSelection({
  offers,
  phase,
  mainAccount,
  account,
  transaction,
  updateTransaction,
}: UseSponsoredFeeSelectionParams): SponsoredFeeSelection {
  const [selectedFeeOptionId, setSelectedFeeOptionId] = useState(STANDARD_FEE_OPTION_ID);
  const [selectionOrigin, setSelectionOrigin] = useState<FeeOptionOrigin>("default");
  const pickedByUser = useRef(false);
  const [snappedMax, setSnappedMax] = useState<SnappedMax | null>(null);
  const amountEditedSinceSnap =
    !!transaction && !transaction.useAllAmount && !restoresMax(transaction, snappedMax);
  const accountChangedSinceSnap = account?.id !== snappedMax?.accountId;
  if (snappedMax && (amountEditedSinceSnap || accountChangedSinceSnap)) setSnappedMax(null);

  // Restores Max only while the amount is still the one a sponsored option snapped it to, so the
  // next pick starts from Max again.
  const commit = useCallback(
    (id: string) => {
      setSelectedFeeOptionId(id);
      setSnappedMax(null);
      const sponsored = id !== STANDARD_FEE_OPTION_ID;
      updateTransaction(
        tx =>
          (restoresMax(tx, snappedMax)
            ? { ...tx, sponsored, useAllAmount: true, amount: new BigNumber(0) }
            : { ...tx, sponsored }) as Transaction,
      );
    },
    [snappedMax, updateTransaction],
  );
  const selectStandard = useCallback(() => commit(STANDARD_FEE_OPTION_ID), [commit]);
  // `sponsored` makes getPendingNativeSpent skip the native fee on the optimistic op; crafting ignores it.
  const selectOption = useCallback(
    (id: string) => {
      const offered =
        id === STANDARD_FEE_OPTION_ID ||
        offers.some(offer => offer.id === id && offer.state !== "withdrawn");
      if (!offered) return;
      pickedByUser.current = true;
      setSelectionOrigin("user");
      if (id !== selectedFeeOptionId) commit(id);
    },
    [offers, selectedFeeOptionId, commit],
  );

  const preselectOption = useCallback(
    (id: string) => {
      if (!pickedByUser.current) commit(id);
    },
    [commit],
  );

  const resetSelection = useCallback(() => {
    pickedByUser.current = false;
    setSelectionOrigin("default");
    setSelectedFeeOptionId(STANDARD_FEE_OPTION_ID);
    setSnappedMax(null);
    updateTransaction(tx => ({ ...tx, sponsored: false }) as Transaction);
  }, [updateTransaction]);

  const sponsoredSelected = selectedFeeOptionId !== STANDARD_FEE_OPTION_ID;
  const committedOffer = useMemo(
    () =>
      offers.find(offer => offer.id === selectedFeeOptionId && offer.state !== "withdrawn") ?? null,
    [offers, selectedFeeOptionId],
  );

  const maxAmount = useMemo(() => maxAmountFor(committedOffer, account), [committedOffer, account]);
  const snapsMax = transaction?.useAllAmount === true && !!maxAmount?.gt(0);
  const selectionSettled = !snapsMax && (!sponsoredSelected || committedOffer !== null);
  const accountId = account?.id;

  // Crafting refuses a Max send, so Max snaps to what the sent token leaves after any rent it pays.
  // The snap turns Max off, so a later quote never moves the amount of an option the user picked.
  useEffect(() => {
    if (!snapsMax || !maxAmount || !accountId) return;
    setSnappedMax({ accountId, amount: maxAmount });
    updateTransaction(tx => ({ ...tx, useAllAmount: false, amount: maxAmount }) as Transaction);
  }, [snapsMax, maxAmount, accountId, updateTransaction]);

  // Past IDLE, the rent is already off the balance, so checking it again would lock Review.
  const shortfalls = useMemo((): SponsoredShortfalls => {
    if (phase !== SPONSORED_PHASE.IDLE || !mainAccount || !account || !transaction) {
      return NO_SHORTFALLS;
    }
    // What picking the offer would send: from Max, it sends the offer's own.
    const amountWith = (offer: SponsoredOffer): BigNumber => {
      const picked = offer.id === selectedFeeOptionId;
      const sendsMax =
        transaction.useAllAmount || (!picked && restoresMax(transaction, snappedMax));
      if (!sendsMax) return transaction.amount;
      const ownMax = maxAmountFor(offer, account);
      return ownMax?.gt(0) ? ownMax : amountSent(account, { ...transaction, useAllAmount: true });
    };
    const entries = offers.flatMap((offer): [string, SponsoredShortfall][] => {
      if (offer.state === "withdrawn") return [];
      const { feeAsset, feeTokenAccount, quote } = offer;
      const amount = amountWith(offer);
      const shortfall = getSponsoredShortfall({
        mainAccount,
        account,
        amount,
        feeAsset,
        feeTokenAccount,
        quote,
      });
      return shortfall ? [[offer.id, shortfall]] : [];
    });
    return entries.length > 0 ? Object.fromEntries(entries) : NO_SHORTFALLS;
  }, [phase, mainAccount, account, transaction, offers, selectedFeeOptionId, snappedMax]);
  const sponsoredShortfall = committedOffer ? (shortfalls[committedOffer.id] ?? null) : null;

  const sponsoredQuoteUnavailable =
    phase === SPONSORED_PHASE.IDLE && committedOffer?.state === "unavailable";

  const quote = committedOffer?.quote ?? null;
  const committedFeeTokenAccount = committedOffer?.feeTokenAccount ?? null;
  const committedMaxAmount = useMemo(
    () =>
      committedFeeTokenAccount && quote
        ? sponsoredMaxAmount(committedFeeTokenAccount, quote.value)
        : null,
    [committedFeeTokenAccount, quote],
  );

  return useMemo(
    () => ({
      selectedFeeOptionId,
      selectionOrigin,
      sponsoredSelected,
      committedOffer,
      selectOption,
      preselectOption,
      selectionSettled,
      selectStandard,
      resetSelection,
      sponsoredMaxAmount: committedMaxAmount,
      shortfalls,
      sponsoredShortfall,
      sponsoredQuoteUnavailable,
    }),
    [
      selectedFeeOptionId,
      selectionOrigin,
      sponsoredSelected,
      committedOffer,
      selectOption,
      preselectOption,
      selectionSettled,
      selectStandard,
      resetSelection,
      committedMaxAmount,
      shortfalls,
      sponsoredShortfall,
      sponsoredQuoteUnavailable,
    ],
  );
}
