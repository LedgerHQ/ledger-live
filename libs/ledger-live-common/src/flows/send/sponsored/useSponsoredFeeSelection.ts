import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BigNumber from "bignumber.js";
import type { AccountLike } from "@ledgerhq/types-live";
import type { Transaction } from "../../../generated/types";
import type { SendFlowTransactionActions } from "../types";
import {
  isSponsoredFeeUnaffordable,
  sponsoredMaxAmount,
  tokenSpendableAfterPending,
} from "./feeAsset";
import { STANDARD_FEE_OPTION_ID, SPONSORED_PHASE, type SponsoredPhase } from "./types";
import type { SponsoredOffer } from "./useSponsoredFeeQuote";

export { STANDARD_FEE_OPTION_ID };

/** Who picked the fee option: only the user does, for now. */
export type FeeOptionOrigin = "user";

type UseSponsoredFeeSelectionParams = Readonly<{
  offers: readonly SponsoredOffer[];
  /** Past IDLE, TX-A's pending op has already taken the rent off the fee token. */
  phase: SponsoredPhase;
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
  selectStandard: () => void;
  /** Drops a finished send's pick so the next send opts in again; the sent amount stays as is. */
  resetSelection: () => void;
  /** Largest amount the committed offer's fee token covers next to its rent; ≤ 0 when nothing fits,
   * null until quoted or when the fee is paid in the native asset. */
  sponsoredMaxAmount: BigNumber | null;
  /** The committed offer can't pay the amount and the rent from its fee token. */
  sponsoredUnaffordable: boolean;
  /** The committed offer has no current price to approve, and none is about to land. */
  sponsoredQuoteUnavailable: boolean;
}>;

const restoresMax = (tx: Transaction, snapped: BigNumber | null): boolean =>
  snapped !== null && !tx.useAllAmount && tx.amount.eq(snapped);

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
  account,
  transaction,
  updateTransaction,
}: UseSponsoredFeeSelectionParams): SponsoredFeeSelection {
  const [selectedFeeOptionId, setSelectedFeeOptionId] = useState(STANDARD_FEE_OPTION_ID);
  const snappedAmountRef = useRef<BigNumber | null>(null);

  // Restores Max only while the amount is still the one a sponsored option snapped it to, so the
  // next pick starts from Max again.
  const commit = useCallback(
    (id: string) => {
      setSelectedFeeOptionId(id);
      const snapped = snappedAmountRef.current;
      snappedAmountRef.current = null;
      const sponsored = id !== STANDARD_FEE_OPTION_ID;
      updateTransaction(
        tx =>
          (restoresMax(tx, snapped)
            ? { ...tx, sponsored, useAllAmount: true, amount: new BigNumber(0) }
            : { ...tx, sponsored }) as Transaction,
      );
    },
    [updateTransaction],
  );
  const selectStandard = useCallback(() => commit(STANDARD_FEE_OPTION_ID), [commit]);
  // `sponsored` makes getPendingNativeSpent skip the native fee on the optimistic op; crafting ignores it.
  const selectOption = useCallback(
    (id: string) => {
      const offered =
        id === STANDARD_FEE_OPTION_ID ||
        offers.some(offer => offer.id === id && offer.state !== "withdrawn");
      if (offered) commit(id);
    },
    [offers, commit],
  );

  const resetSelection = useCallback(() => {
    setSelectedFeeOptionId(STANDARD_FEE_OPTION_ID);
    snappedAmountRef.current = null;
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

  // Crafting refuses a Max send, so Max snaps to what the sent token leaves after any rent it pays.
  // The snap turns Max off, so a later quote never moves the amount under the user.
  useEffect(() => {
    if (!snapsMax || !maxAmount) return;
    snappedAmountRef.current = maxAmount;
    updateTransaction(tx => ({ ...tx, useAllAmount: false, amount: maxAmount }) as Transaction);
  }, [snapsMax, maxAmount, updateTransaction]);

  // A Max about to snap fits by construction, so it isn't flagged for the render before the snap.
  // Past IDLE, the rent is already off the balance, so checking it again would lock Review.
  const quote = committedOffer?.quote ?? null;
  const sponsoredUnaffordable =
    !!committedOffer &&
    !!quote &&
    phase === SPONSORED_PHASE.IDLE &&
    !snapsMax &&
    !!account &&
    !!transaction &&
    isSponsoredFeeUnaffordable({
      account,
      transaction,
      feeAsset: committedOffer.feeAsset,
      feeTokenAccount: committedOffer.feeTokenAccount,
      rentValue: quote.value,
    });

  const sponsoredQuoteUnavailable =
    phase === SPONSORED_PHASE.IDLE && committedOffer?.state === "unavailable";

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
      selectionOrigin: "user" as const,
      sponsoredSelected,
      committedOffer,
      selectOption,
      selectStandard,
      resetSelection,
      sponsoredMaxAmount: committedMaxAmount,
      sponsoredUnaffordable,
      sponsoredQuoteUnavailable,
    }),
    [
      selectedFeeOptionId,
      sponsoredSelected,
      committedOffer,
      selectOption,
      selectStandard,
      resetSelection,
      committedMaxAmount,
      sponsoredUnaffordable,
      sponsoredQuoteUnavailable,
    ],
  );
}
