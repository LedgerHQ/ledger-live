/**
 * @jest-environment jsdom
 */
import { useCallback, useState } from "react";
import { act, renderHook } from "@testing-library/react";
import BigNumber from "bignumber.js";
import type { Account, AccountLike, TokenAccount } from "@ledgerhq/types-live";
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
const quoteOf = (feeAsset: SponsoredFeeAsset, value = 3_200_000n): SponsoredFeeQuote => ({
  feeAsset,
  value,
  originalValue: 13_000_000n,
  networkFees: { rentPayment: 0n, transfer: 0n },
  topUp: { total: 0n, forPayment: 0n },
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

const tronAccount = (spendable: number) =>
  ({
    type: "Account",
    id: "tron",
    spendableBalance: new BigNumber(spendable),
    pendingOperations: [],
  }) as unknown as Account;

const HUNDRED_TRX = tronAccount(100_000_000);
const ONE_SUN_SHORT_OF_THE_RENT = tronAccount(3_199_999);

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
  mainAccount?: Account;
  account?: AccountLike;
  initialTransaction?: Transaction;
};

/** Holds the transaction the way the send flow does, so each update feeds the next render. */
function useHarness({
  offers = [usdtOffer(), trxOffer()],
  phase = SPONSORED_PHASE.IDLE,
  mainAccount = HUNDRED_TRX,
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
    mainAccount,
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
    expect(result.current.selection.selectionOrigin).toBe("default");
    expect(result.current.selection.committedOffer).toBeNull();
    expect(result.current.transaction).toBe(initialTransaction);
  });

  it("turns a pre-selected option into the user's pick on selectOption, keeping the amount", () => {
    const { result } = render({ initialTransaction: MAX_TRANSACTION });
    act(() => result.current.selection.preselectOption("tronify"));
    expect(result.current.selection.selectionOrigin).toBe("default");
    const preselected = result.current.transaction;

    act(() => result.current.selection.selectOption("tronify"));

    expect(result.current.selection.selectionOrigin).toBe("user");
    expect(result.current.transaction).toBe(preselected);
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
      expect(result.current.selection.sponsoredShortfall).toBe("feeToken");
    });

    it("restores Max before snapping again when the pick moves from TRX to USDT", () => {
      const { result } = render({ initialTransaction: MAX_TRANSACTION });
      act(() => result.current.selection.selectOption("tronify-trx"));

      act(() => result.current.selection.selectOption("tronify"));

      expect(result.current.transaction.amount).toEqual(SNAPPED_MAX);
    });

    it("doesn't take a whole balance typed by hand after a snap for Max", () => {
      const { result } = render({ initialTransaction: MAX_TRANSACTION });
      act(() => result.current.selection.selectOption("tronify-trx"));
      act(() => result.current.editAmount(5_000_000));
      act(() => result.current.editAmount(WHOLE_BALANCE.toNumber()));

      act(() => result.current.selection.selectStandard());

      expect(result.current.transaction.useAllAmount).toBe(false);
      expect(result.current.transaction.amount).toEqual(WHOLE_BALANCE);
    });

    it("doesn't restore Max for the same amount on another account", () => {
      const { result, rerender } = render({ initialTransaction: MAX_TRANSACTION });
      act(() => result.current.selection.selectOption("tronify-trx"));

      rerender({ account: { ...USDT_ACCOUNT, id: "other|usdt" } });
      act(() => result.current.selection.selectStandard());

      expect(result.current.transaction.useAllAmount).toBe(false);
    });

    describe("what it makes unaffordable, render by render", () => {
      const shortfallsWhilePicking = (id: string, props: HarnessProps) => {
        const seen: (string | null)[] = [];
        const { result } = renderHook(() => {
          const harness = useHarness({ initialTransaction: MAX_TRANSACTION, ...props });
          if (harness.selection.sponsoredSelected) {
            seen.push(harness.selection.sponsoredShortfall);
          }
          return harness;
        });
        act(() => result.current.selection.selectOption(id));
        return seen;
      };

      it.each(["tronify", "tronify-trx"])("is never %s while it can be paid", id => {
        expect(new Set(shortfallsWhilePicking(id, {}))).toEqual(new Set([null]));
      });

      it("is a TRX rent one sun short, from the render before the snap", () => {
        const props = { mainAccount: ONE_SUN_SHORT_OF_THE_RENT };

        expect(new Set(shortfallsWhilePicking("tronify-trx", props))).toEqual(new Set(["native"]));
      });
    });
  });

  describe("shortfalls", () => {
    const largeTransaction = transactionOf(9_000_000);

    it("are told for every option while Regular is picked", () => {
      const { result } = render({
        initialTransaction: largeTransaction,
        mainAccount: ONE_SUN_SHORT_OF_THE_RENT,
      });

      expect(result.current.selection.shortfalls).toEqual({
        tronify: "feeToken",
        "tronify-trx": "native",
      });
      expect(result.current.selection.sponsoredShortfall).toBeNull();
    });

    it.each([
      ["tronify", "feeToken"],
      ["tronify-trx", null],
    ])("count the typed amount only where the rent is paid in USDT (%s)", (id, expected) => {
      const { result } = render({ initialTransaction: largeTransaction });

      act(() => result.current.selection.selectOption(id));

      expect(result.current.selection.sponsoredShortfall).toBe(expected);
    });

    it("keep the same object while nothing is short", () => {
      const { result, rerender } = render();
      const before = result.current.selection.shortfalls;

      rerender({ offers: [usdtOffer(), trxOffer()] });

      expect(result.current.selection.shortfalls).toBe(before);
    });

    it("aren't told for an unquoted or withdrawn offer", () => {
      const { result, rerender } = render({ initialTransaction: largeTransaction });
      act(() => result.current.selection.selectOption("tronify"));

      rerender({ offers: [usdtOffer("loading")] });
      expect(result.current.selection.sponsoredShortfall).toBeNull();

      rerender({ offers: [usdtOffer("withdrawn")] });
      expect(result.current.selection.shortfalls).toEqual({});
    });

    it("don't count the rent twice once TX-A's pending op has taken it off the balance", () => {
      const rentReserved = usdtAccount(10_000_000, [
        { type: "OUT", value: new BigNumber(3_200_000) },
      ]);
      const snapped = transactionOf(SNAPPED_MAX);
      const { result, rerender } = render({ initialTransaction: snapped });
      act(() => result.current.selection.selectOption("tronify"));

      rerender({
        account: rentReserved,
        offers: [usdtOffer("live", rentReserved)],
        phase: SPONSORED_PHASE.TRANSFER,
      });

      expect(result.current.selection.sponsoredSelected).toBe(true);
      expect(result.current.selection.sponsoredShortfall).toBeNull();
    });

    describe("on Max", () => {
      const RENT = 3_170_000n;
      const holding = (account: TokenAccount): HarnessProps => ({
        initialTransaction: MAX_TRANSACTION,
        account,
        offers: [
          { ...usdtOffer("live", account), quote: quoteOf(USDT_FEE_ASSET, RENT) },
          trxOffer(),
        ],
      });

      it.each([
        ["0 USDT", 0, "feeToken"],
        ["2 USDT", 2_000_000, "feeToken"],
        ["3.20 USDT, less than the 3.17 rent and its margin", 3_200_000, "feeToken"],
        ["10 USDT", 10_000_000, undefined],
      ])("count what is left after the USDT rent, picked or not, with %s", (_, usdt, expected) => {
        const { result } = render(holding(usdtAccount(usdt)));
        expect(result.current.selection.shortfalls).toEqual(expected ? { tronify: expected } : {});

        act(() => result.current.selection.selectOption("tronify"));

        expect(result.current.selection.shortfalls.tronify).toBe(expected);
      });

      it("use the USDT option's own Max while the TRX option has snapped the amount", () => {
        const { result } = render(holding(USDT_ACCOUNT));

        act(() => result.current.selection.selectOption("tronify-trx"));

        expect(result.current.transaction.amount).toEqual(WHOLE_BALANCE);
        expect(result.current.selection.shortfalls).toEqual({});
      });

      it("count the balance a sync brings, not the amount the TRX option snapped before it", () => {
        const { result, rerender } = render(holding(usdtAccount(20_000)));
        act(() => result.current.selection.selectOption("tronify-trx"));
        expect(result.current.transaction.amount).toEqual(new BigNumber(20_000));

        rerender(holding(usdtAccount(3_200_000)));

        expect(result.current.selection.shortfalls).toEqual({ tronify: "feeToken" });
      });

      it("leave only the USDT option short when every USDT is in a pending send", () => {
        const allPending = usdtAccount(10_000_000, [
          { type: "OUT", value: new BigNumber(10_000_000) },
        ]);

        const { result } = render(holding(allPending));

        expect(result.current.selection.shortfalls).toEqual({ tronify: "feeToken" });
      });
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
