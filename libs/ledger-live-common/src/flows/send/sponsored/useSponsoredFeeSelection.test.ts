/**
 * @jest-environment jsdom
 */
import { useCallback, useState } from "react";
import { act, renderHook } from "@testing-library/react";
import BigNumber from "bignumber.js";
import type { AccountLike, TokenAccount } from "@ledgerhq/types-live";
import type { Transaction } from "../../../generated/types";
import type {
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";
import { USDT_FEE_ASSET } from "./fixtures/usdt";
import { SPONSORED_PHASE, type SponsoredPhase } from "./types";
import type { SponsoredOffer, SponsoredOfferState } from "./useSponsoredFeeQuote";
import { STANDARD_FEE_OPTION_ID, useSponsoredFeeSelection } from "./useSponsoredFeeSelection";

const TRX_FEE_ASSET: SponsoredFeeAsset = {
  type: "native",
  unit: { name: "TRX", code: "TRX", magnitude: 6 },
};
const quoteOf = (feeAsset: SponsoredFeeAsset): SponsoredFeeQuote => ({
  feeAsset,
  value: 3_200_000n,
  originalValue: 13_000_000n,
  networkFees: { rentPayment: 0n, transfer: 0n },
});
// 10 USDT spendable, less the 3.2 USDT rent and its 1% margin.
const SNAPPED_MAX = new BigNumber(6_768_000);
const WHOLE_BALANCE = new BigNumber(10_000_000);

const usdtAccount = (spendable = 10_000_000, pendingOperations: unknown[] = []) =>
  ({
    type: "TokenAccount",
    id: "tron|usdt",
    spendableBalance: new BigNumber(spendable),
    pendingOperations,
  }) as unknown as TokenAccount;

const USDT_ACCOUNT = usdtAccount();

const usdtOffer = (
  state: SponsoredOfferState = "live",
  feeTokenAccount: TokenAccount | null = USDT_ACCOUNT,
): SponsoredOffer => ({
  id: "tronify",
  feeAsset: USDT_FEE_ASSET,
  quote: state === "withdrawn" || state === "loading" ? null : quoteOf(USDT_FEE_ASSET),
  quotedAt: 0,
  state,
  feeTokenAccount,
});

const trxOffer = (state: SponsoredOfferState = "live"): SponsoredOffer => ({
  id: "tronify-trx",
  feeAsset: TRX_FEE_ASSET,
  quote: state === "withdrawn" || state === "loading" ? null : quoteOf(TRX_FEE_ASSET),
  quotedAt: 0,
  state,
  feeTokenAccount: null,
});

const transactionOf = (amount: number | BigNumber, useAllAmount = false) =>
  ({ family: "tron", amount: new BigNumber(amount), useAllAmount }) as unknown as Transaction;

const ONE_USDT_TRANSACTION = transactionOf(1_000_000);
const MAX_TRANSACTION = transactionOf(0, true);

type HarnessProps = {
  offers?: readonly SponsoredOffer[];
  phase?: SponsoredPhase;
  account?: AccountLike;
  initialTransaction?: Transaction;
};

/** Holds the transaction the way the send flow does, so each update feeds the next render. */
function useHarness({
  offers = [usdtOffer(), trxOffer()],
  phase = SPONSORED_PHASE.IDLE,
  account = USDT_ACCOUNT,
  initialTransaction = ONE_USDT_TRANSACTION,
}: HarnessProps) {
  const [transaction, setTransaction] = useState(initialTransaction);
  const updateTransaction = useCallback(
    (updater: (tx: Transaction) => Transaction) => setTransaction(updater),
    [],
  );
  const selection = useSponsoredFeeSelection({
    offers,
    phase,
    account,
    transaction,
    updateTransaction,
  });
  const editAmount = (amount: number) =>
    updateTransaction(tx => ({ ...tx, amount: new BigNumber(amount) }) as Transaction);
  return {
    selection,
    transaction: transaction as Transaction & { sponsored?: boolean },
    editAmount,
  };
}

const render = (props: HarnessProps = {}) =>
  renderHook((p: HarnessProps) => useHarness(p), { initialProps: props });

describe("useSponsoredFeeSelection", () => {
  it("starts on the standard fee and leaves the transaction untouched", () => {
    const initialTransaction = transactionOf(1_000_000);
    const { result } = render({ initialTransaction });

    expect(result.current.selection.selectedFeeOptionId).toBe(STANDARD_FEE_OPTION_ID);
    expect(result.current.selection.sponsoredSelected).toBe(false);
    expect(result.current.selection.committedOffer).toBeNull();
    expect(result.current.transaction).toBe(initialTransaction);
  });

  it.each(["tronify", "tronify-trx"])(
    "commits %s as the user's pick and marks the transaction sponsored",
    id => {
      const { result } = render();

      act(() => result.current.selection.selectOption(id));

      expect(result.current.selection).toMatchObject({
        selectedFeeOptionId: id,
        selectionOrigin: "user",
        sponsoredSelected: true,
        committedOffer: { id },
      });
      expect(result.current.transaction.sponsored).toBe(true);
    },
  );

  it("clears the sponsored mark on selectStandard", () => {
    const { result } = render();
    act(() => result.current.selection.selectOption("tronify"));

    act(() => result.current.selection.selectStandard());

    expect(result.current.selection.selectedFeeOptionId).toBe(STANDARD_FEE_OPTION_ID);
    expect(result.current.transaction.sponsored).toBe(false);
  });

  it.each([
    ["isn't offered", [usdtOffer()]],
    ["is withdrawn", [usdtOffer(), trxOffer("withdrawn")]],
  ])("ignores a pick of an option that %s", (_, offers) => {
    const { result } = render({ offers });

    act(() => result.current.selection.selectOption("tronify-trx"));

    expect(result.current.selection.sponsoredSelected).toBe(false);
    expect(result.current.transaction.sponsored).toBeUndefined();
  });

  it.each([
    ["withdrawn", [usdtOffer(), trxOffer("withdrawn")]],
    ["no longer listed", [usdtOffer()]],
  ])("drops the committed offer once it is %s, keeping the pick", (_, offers) => {
    const { result, rerender } = render();
    act(() => result.current.selection.selectOption("tronify-trx"));

    rerender({ offers });

    expect(result.current.selection.selectedFeeOptionId).toBe("tronify-trx");
    expect(result.current.selection.committedOffer).toBeNull();
  });

  it("exposes what the USDT fee token leaves after the rent and its margin, once quoted", () => {
    const { result, rerender } = render({ offers: [usdtOffer("loading"), trxOffer()] });
    act(() => result.current.selection.selectOption("tronify"));
    expect(result.current.selection.sponsoredMaxAmount).toBeNull();

    rerender({});

    expect(result.current.selection.sponsoredMaxAmount).toEqual(SNAPPED_MAX);
  });

  it("exposes no sponsored max for a rent paid in TRX", () => {
    const { result } = render();

    act(() => result.current.selection.selectOption("tronify-trx"));

    expect(result.current.selection.sponsoredMaxAmount).toBeNull();
  });

  describe("Max", () => {
    it("snaps to what the fee token leaves after a USDT rent and its margin", () => {
      const { result } = render({ initialTransaction: MAX_TRANSACTION });

      act(() => result.current.selection.selectOption("tronify"));

      expect(result.current.transaction.useAllAmount).toBe(false);
      expect(result.current.transaction.amount).toEqual(SNAPPED_MAX);
    });

    it("snaps to the token's whole spendable balance on a TRX rent", () => {
      const { result } = render({ initialTransaction: MAX_TRANSACTION });

      act(() => result.current.selection.selectOption("tronify-trx"));

      expect(result.current.transaction.useAllAmount).toBe(false);
      expect(result.current.transaction.amount).toEqual(WHOLE_BALANCE);
    });

    it("counts the token's unsynced outgoing ops on a TRX rent", () => {
      const pending = usdtAccount(10_000_000, [{ type: "OUT", value: new BigNumber(1_000_000) }]);
      const { result } = render({ initialTransaction: MAX_TRANSACTION, account: pending });

      act(() => result.current.selection.selectOption("tronify-trx"));

      expect(result.current.transaction.amount).toEqual(new BigNumber(9_000_000));
    });

    it("restores Max before snapping again when the pick moves from USDT to TRX", () => {
      const { result } = render({ initialTransaction: MAX_TRANSACTION });
      act(() => result.current.selection.selectOption("tronify"));

      act(() => result.current.selection.selectOption("tronify-trx"));

      expect(result.current.transaction.amount).toEqual(WHOLE_BALANCE);
    });

    it("snaps once a quote that arrives after the pick lands", () => {
      const { result, rerender } = render({
        initialTransaction: MAX_TRANSACTION,
        offers: [usdtOffer("loading")],
      });
      act(() => result.current.selection.selectOption("tronify"));
      expect(result.current.transaction.useAllAmount).toBe(true);

      rerender({ initialTransaction: MAX_TRANSACTION, offers: [usdtOffer()] });

      expect(result.current.transaction.amount).toEqual(SNAPPED_MAX);
    });

    it.each(["tronify", "tronify-trx"])(
      "restores Max on the standard fee while the amount is still the one %s snapped",
      id => {
        const { result } = render({ initialTransaction: MAX_TRANSACTION });
        act(() => result.current.selection.selectOption(id));

        act(() => result.current.selection.selectStandard());

        expect(result.current.transaction.useAllAmount).toBe(true);
        expect(result.current.transaction.amount).toEqual(new BigNumber(0));
      },
    );

    it("keeps an amount the user edited after the snap", () => {
      const { result } = render({ initialTransaction: MAX_TRANSACTION });
      act(() => result.current.selection.selectOption("tronify"));
      act(() => result.current.editAmount(5_000_000));

      act(() => result.current.selection.selectStandard());

      expect(result.current.transaction.useAllAmount).toBe(false);
      expect(result.current.transaction.amount).toEqual(new BigNumber(5_000_000));
    });

    it("drops the pick on resetSelection, keeping the sent amount instead of restoring Max", () => {
      const { result } = render({ initialTransaction: MAX_TRANSACTION });
      act(() => result.current.selection.selectOption("tronify"));

      act(() => result.current.selection.resetSelection());

      expect(result.current.selection.selectedFeeOptionId).toBe(STANDARD_FEE_OPTION_ID);
      expect(result.current.transaction.sponsored).toBe(false);
      expect(result.current.transaction.useAllAmount).toBe(false);
      expect(result.current.transaction.amount).toEqual(SNAPPED_MAX);

      act(() => result.current.selection.selectStandard());
      expect(result.current.transaction.useAllAmount).toBe(false);
    });

    it("leaves Max alone when the send spends another asset", () => {
      const { result } = render({
        initialTransaction: MAX_TRANSACTION,
        account: { type: "Account", id: "tron" } as AccountLike,
      });

      act(() => result.current.selection.selectOption("tronify-trx"));

      expect(result.current.transaction.useAllAmount).toBe(true);
    });

    it("leaves Max alone and flags it when nothing is left after the rent and its margin", () => {
      const poor = usdtAccount(3_000_000);
      const { result } = render({
        initialTransaction: MAX_TRANSACTION,
        account: poor,
        offers: [usdtOffer("live", poor)],
      });

      act(() => result.current.selection.selectOption("tronify"));

      expect(result.current.transaction.useAllAmount).toBe(true);
      expect(result.current.selection.sponsoredUnaffordable).toBe(true);
    });

    it("never flags a Max about to snap as unaffordable", () => {
      const flagged: boolean[] = [];
      const { result } = renderHook(() => {
        const harness = useHarness({ initialTransaction: MAX_TRANSACTION });
        flagged.push(harness.selection.sponsoredUnaffordable);
        return harness;
      });

      act(() => result.current.selection.selectOption("tronify"));

      expect(result.current.transaction.amount).toEqual(SNAPPED_MAX);
      expect(flagged).not.toContain(true);
    });
  });

  describe("sponsoredUnaffordable", () => {
    const largeTransaction = transactionOf(9_000_000);

    it("flags a USDT pick the fee token can't cover with the rent", () => {
      const { result } = render({ initialTransaction: largeTransaction });

      act(() => result.current.selection.selectOption("tronify"));

      expect(result.current.selection.sponsoredUnaffordable).toBe(true);
    });

    it("never flags a TRX pick", () => {
      const { result } = render({ initialTransaction: largeTransaction });

      act(() => result.current.selection.selectOption("tronify-trx"));

      expect(result.current.selection.sponsoredUnaffordable).toBe(false);
    });

    it("never flags the standard fee", () => {
      const { result } = render({ initialTransaction: largeTransaction });

      expect(result.current.selection.sponsoredUnaffordable).toBe(false);
    });

    it("doesn't flag the pick while its offer is unquoted or withdrawn", () => {
      const { result, rerender } = render({ initialTransaction: largeTransaction });
      act(() => result.current.selection.selectOption("tronify"));

      rerender({ initialTransaction: largeTransaction, offers: [usdtOffer("loading")] });
      expect(result.current.selection.sponsoredUnaffordable).toBe(false);

      rerender({ initialTransaction: largeTransaction, offers: [usdtOffer("withdrawn")] });
      expect(result.current.selection.sponsoredUnaffordable).toBe(false);
    });

    it("doesn't count the rent twice once TX-A's pending op has taken it off the balance", () => {
      const rentReserved = usdtAccount(10_000_000, [
        { type: "OUT", value: new BigNumber(3_200_000) },
      ]);
      const snapped = transactionOf(SNAPPED_MAX);
      const { result, rerender } = render({ initialTransaction: snapped });
      act(() => result.current.selection.selectOption("tronify"));

      rerender({
        initialTransaction: snapped,
        account: rentReserved,
        offers: [usdtOffer("live", rentReserved)],
        phase: SPONSORED_PHASE.TRANSFER,
      });

      expect(result.current.selection.sponsoredSelected).toBe(true);
      expect(result.current.selection.sponsoredUnaffordable).toBe(false);
    });
  });

  describe("sponsoredQuoteUnavailable", () => {
    const offers = [usdtOffer(), trxOffer("unavailable")];

    it("flags a pick that has no price", () => {
      const { result, rerender } = render();
      act(() => result.current.selection.selectOption("tronify-trx"));
      expect(result.current.selection.sponsoredQuoteUnavailable).toBe(false);

      rerender({ offers });

      expect(result.current.selection.selectedFeeOptionId).toBe("tronify-trx");
      expect(result.current.selection.sponsoredQuoteUnavailable).toBe(true);
    });

    it("doesn't flag another pick, nor one whose rent is under way", () => {
      const { result, rerender } = render({ offers });
      expect(result.current.selection.sponsoredQuoteUnavailable).toBe(false);

      act(() => result.current.selection.selectOption("tronify-trx"));
      rerender({ offers, phase: SPONSORED_PHASE.TRANSFER });

      expect(result.current.selection.sponsoredQuoteUnavailable).toBe(false);
    });
  });
});
