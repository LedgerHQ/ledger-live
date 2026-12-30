/**
 * @jest-environment jsdom
 */
import { useCallback, useState } from "react";
import { act, renderHook } from "@testing-library/react";
import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import type { Account, TokenAccount } from "@ledgerhq/types-live";
import type { Transaction } from "../../../generated/types";
import type {
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";
import { USDT_FEE_ASSET } from "./fixtures/usdt";
import { SPONSORED_PHASE, STANDARD_FEE_OPTION_ID } from "./types";
import { useFeeOptionPreselection } from "./useFeeOptionPreselection";
import { useSponsoredFeeAmounts } from "./useSponsoredFeeAmounts";
import type { SponsoredOffer, SponsoredOfferState } from "./useSponsoredFeeQuote";
import { useSponsoredFeeSelection } from "./useSponsoredFeeSelection";

const USDT_RENT = "tronify";
const TRX_RENT = "tronify-trx";
const TRX_UNIT = getCryptoCurrencyById("tron").units[0];
const USD_UNIT = getFiatCurrencyByTicker("USD").units[0];
const TRX_FEE_ASSET: SponsoredFeeAsset = { type: "native", unit: TRX_UNIT };

const CENTS_PER_SUN = 25e-6;
const CENTS_PER_USDT_UNIT = 1e-4;
const valueInFiat = (asset: SponsoredFeeAsset, amount: bigint) =>
  new BigNumber(amount.toString()).times(
    asset.type === "native" ? CENTS_PER_SUN : CENTS_PER_USDT_UNIT,
  );
const withoutFiatPrice = () => null;

const TEN_USDT = new BigNumber(10_000_000);
const USDT_ACCOUNT = {
  type: "TokenAccount",
  id: "tron|usdt",
  spendableBalance: TEN_USDT,
  pendingOperations: [],
} as unknown as TokenAccount;

const holdingTrx = (sun: number) =>
  ({
    type: "Account",
    id: "tron",
    spendableBalance: new BigNumber(sun),
    pendingOperations: [],
  }) as unknown as Account;
const RICH_IN_TRX = holdingTrx(100_000_000);
const NO_TRX = holdingTrx(0);

const REGULAR_FEE_4_USD = 16_000_000n;
const REGULAR_FEE_WITH_OWN_ENERGY = 345_000n;

const offer = (
  id: typeof USDT_RENT | typeof TRX_RENT,
  value: bigint,
  { originalValue = REGULAR_FEE_4_USD, state = "live" as SponsoredOfferState } = {},
): SponsoredOffer => {
  const feeAsset = id === USDT_RENT ? USDT_FEE_ASSET : TRX_FEE_ASSET;
  const quote: SponsoredFeeQuote = {
    feeAsset,
    value,
    originalValue,
    networkFees: { rentPayment: 0n, transfer: 0n },
    topUp: { total: 0n, forPayment: 0n },
  };
  const unquoted = state === "loading" || state === "withdrawn";
  return {
    id,
    feeAsset,
    quote: unquoted ? null : quote,
    quotedAt: unquoted ? null : 0,
    state,
    feeTokenAccount: id === USDT_RENT ? USDT_ACCOUNT : null,
  };
};

const usdtRent3Usd = offer(USDT_RENT, 3_000_000n);
const usdtRent4Usd = offer(USDT_RENT, 4_000_000n);
const usdtRent5Usd = offer(USDT_RENT, 5_000_000n);
const trxRent2Usd = offer(TRX_RENT, 8_000_000n);
const trxRent3Usd = offer(TRX_RENT, 12_000_000n);
const trxRent4Usd = offer(TRX_RENT, 16_000_000n);

const transactionOf = (amount: number, useAllAmount = false) =>
  ({ family: "tron", amount: new BigNumber(amount), useAllAmount }) as unknown as Transaction;
const ONE_USDT = transactionOf(1_000_000);
const MAX = transactionOf(0, true);

type Props = {
  offers: readonly SponsoredOffer[];
  mainAccount?: Account;
  active?: boolean;
  initialTransaction?: Transaction;
  fiat?: Parameters<typeof useSponsoredFeeAmounts>[0]["valueInFiat"];
};

function useSend({
  offers,
  mainAccount = RICH_IN_TRX,
  active = true,
  initialTransaction = ONE_USDT,
  fiat = valueInFiat,
}: Props) {
  const [transaction, setTransaction] = useState(initialTransaction);
  const updateTransaction = useCallback(
    (updater: (tx: Transaction) => Transaction) => setTransaction(updater),
    [],
  );
  const selection = useSponsoredFeeSelection({
    offers,
    phase: SPONSORED_PHASE.IDLE,
    mainAccount,
    account: USDT_ACCOUNT,
    transaction,
    updateTransaction,
  });
  const { comparison } = useSponsoredFeeAmounts({
    offers,
    shortfalls: selection.shortfalls,
    valueInFiat: fiat,
    committedOfferId: selection.committedOffer?.id ?? null,
    nativeUnit: TRX_UNIT,
    fiatUnit: USD_UNIT,
    shownRegularFee: null,
  });
  useFeeOptionPreselection({ active, offers, comparison, mainAccount, selection });
  const typeAmount = (amount: number) =>
    updateTransaction(tx => ({ ...tx, amount: new BigNumber(amount) }) as Transaction);
  return {
    selection,
    transaction: transaction as Transaction & { sponsored?: boolean },
    typeAmount,
    pressMax: () => updateTransaction(() => MAX),
  };
}

const render = (props: Props) => renderHook((p: Props) => useSend(p), { initialProps: props });

describe("useFeeOptionPreselection", () => {
  it.each<[string, Props, string]>([
    ["the TRX rent when it is the cheapest", { offers: [usdtRent3Usd, trxRent2Usd] }, TRX_RENT],
    ["the USDT rent when it is the cheapest", { offers: [usdtRent3Usd, trxRent4Usd] }, USDT_RENT],
    [
      "Regular when the sender's own energy makes it the cheapest",
      {
        offers: [
          offer(USDT_RENT, 3_000_000n, { originalValue: REGULAR_FEE_WITH_OWN_ENERGY }),
          offer(TRX_RENT, 1_535_000n, { originalValue: REGULAR_FEE_WITH_OWN_ENERGY }),
        ],
      },
      STANDARD_FEE_OPTION_ID,
    ],
    ["the USDT rent when it costs as much as Regular", { offers: [usdtRent4Usd] }, USDT_RENT],
    ["the TRX rent when it costs as much as Regular", { offers: [trxRent4Usd] }, TRX_RENT],
    ["the TRX rent on a tie with USDT", { offers: [usdtRent3Usd, trxRent3Usd] }, TRX_RENT],
    [
      "the next cheapest when the cheapest isn't affordable",
      { offers: [offer(USDT_RENT, 9_500_000n, { originalValue: 60_000_000n }), trxRent3Usd] },
      TRX_RENT,
    ],
    [
      "the TRX rent when the account can pay it but not Regular",
      { offers: [usdtRent5Usd, trxRent3Usd], mainAccount: holdingTrx(12_000_000) },
      TRX_RENT,
    ],
    [
      "the USDT rent without TRX, even dearer than Regular",
      { offers: [usdtRent5Usd, trxRent2Usd], mainAccount: NO_TRX },
      USDT_RENT,
    ],
    [
      "the USDT rent one sun short of Regular",
      { offers: [usdtRent5Usd], mainAccount: holdingTrx(15_999_999) },
      USDT_RENT,
    ],
    [
      "Regular over a dearer USDT rent with exactly Regular's fee in TRX",
      { offers: [usdtRent5Usd], mainAccount: holdingTrx(16_000_000) },
      STANDARD_FEE_OPTION_ID,
    ],
    [
      "Regular without TRX when the USDT quote failed",
      { offers: [offer(USDT_RENT, 0n, { state: "withdrawn" }), trxRent2Usd], mainAccount: NO_TRX },
      STANDARD_FEE_OPTION_ID,
    ],
    [
      "Regular without TRX when the USDT rent has no current price",
      {
        offers: [offer(USDT_RENT, 3_000_000n, { state: "unavailable" }), trxRent2Usd],
        mainAccount: NO_TRX,
      },
      STANDARD_FEE_OPTION_ID,
    ],
    [
      "Regular when nothing is affordable",
      {
        offers: [usdtRent3Usd, trxRent2Usd],
        mainAccount: NO_TRX,
        initialTransaction: transactionOf(9_000_000),
      },
      STANDARD_FEE_OPTION_ID,
    ],
    [
      "the TRX rent without a fiat price, USDT being incomparable",
      { offers: [usdtRent3Usd, trxRent3Usd], fiat: withoutFiatPrice },
      TRX_RENT,
    ],
    [
      "the USDT rent without TRX nor a fiat price",
      { offers: [usdtRent3Usd, trxRent3Usd], mainAccount: NO_TRX, fiat: withoutFiatPrice },
      USDT_RENT,
    ],
  ])("pre-selects %s", (_, props, expected) => {
    const { result } = render(props);

    expect(result.current.selection.selectedFeeOptionId).toBe(expected);
    expect(result.current.selection.selectionOrigin).toBe("default");
    expect(!!result.current.transaction.sponsored).toBe(expected !== STANDARD_FEE_OPTION_ID);
  });

  it.each<SponsoredOfferState>(["loading", "expired"])(
    "waits for every quote before it moves while one is %s",
    state => {
      const { result, rerender } = render({
        offers: [usdtRent3Usd, offer(TRX_RENT, 8_000_000n, { state })],
      });
      expect(result.current.selection.selectedFeeOptionId).toBe(STANDARD_FEE_OPTION_ID);

      rerender({ offers: [usdtRent3Usd, trxRent2Usd] });

      expect(result.current.selection.selectedFeeOptionId).toBe(TRX_RENT);
    },
  );

  it("follows the cheapest option as quotes and the amount change, until the user picks", () => {
    const { result, rerender } = render({ offers: [usdtRent3Usd, trxRent4Usd] });
    expect(result.current.selection.selectedFeeOptionId).toBe(USDT_RENT);

    act(() => result.current.typeAmount(9_000_000));
    expect(result.current.selection.selectedFeeOptionId).toBe(TRX_RENT);

    rerender({ offers: [usdtRent3Usd, offer(TRX_RENT, 20_000_000n)] });
    expect(result.current.selection.selectedFeeOptionId).toBe(STANDARD_FEE_OPTION_ID);
  });

  it.each([STANDARD_FEE_OPTION_ID, USDT_RENT, TRX_RENT])(
    "never moves %s once the user picked it, whatever the quotes and the amount",
    picked => {
      const { result, rerender } = render({ offers: [usdtRent3Usd, trxRent2Usd] });
      act(() => result.current.selection.selectOption(picked));

      rerender({ offers: [usdtRent3Usd, trxRent4Usd] });
      rerender({ offers: [usdtRent5Usd, trxRent2Usd] });
      act(() => result.current.typeAmount(9_000_000));

      expect(result.current.selection.selectedFeeOptionId).toBe(picked);
      expect(result.current.selection.selectionOrigin).toBe("user");
    },
  );

  it("doesn't pre-select another option after the user's pick was withdrawn", () => {
    const { result, rerender } = render({ offers: [usdtRent3Usd, trxRent2Usd] });
    act(() => result.current.selection.selectOption(USDT_RENT));

    rerender({ offers: [offer(USDT_RENT, 0n, { state: "withdrawn" }), trxRent2Usd] });
    act(() => result.current.selection.selectStandard());

    expect(result.current.selection.selectedFeeOptionId).toBe(STANDARD_FEE_OPTION_ID);
  });

  it("ignores a pre-selection that lands after the user's pick", () => {
    const { result } = render({ offers: [usdtRent3Usd, trxRent2Usd] });
    const { selectOption, preselectOption } = result.current.selection;

    act(() => {
      selectOption(TRX_RENT);
      preselectOption(USDT_RENT);
    });

    expect(result.current.selection.selectedFeeOptionId).toBe(TRX_RENT);
  });

  it("pre-selects again for the next send", () => {
    const { result } = render({ offers: [trxRent2Usd] });
    act(() => result.current.selection.selectOption(STANDARD_FEE_OPTION_ID));

    act(() => result.current.selection.resetSelection());

    expect(result.current.selection.selectedFeeOptionId).toBe(TRX_RENT);
    expect(result.current.selection.selectionOrigin).toBe("default");
  });

  it("moves nothing while inactive", () => {
    const { result, rerender } = render({ offers: [trxRent2Usd], active: false });
    expect(result.current.selection.selectedFeeOptionId).toBe(STANDARD_FEE_OPTION_ID);

    rerender({ offers: [trxRent2Usd] });

    expect(result.current.selection.selectedFeeOptionId).toBe(TRX_RENT);
  });

  describe("on Max", () => {
    const tenUsdtLessRentAndMargin = (rent: number) => TEN_USDT.minus(rent).minus(rent / 100);

    it("snaps the amount down by a pre-selected USDT rent and its margin", () => {
      const { result } = render({ offers: [usdtRent3Usd], initialTransaction: MAX });

      expect(result.current.selection.selectedFeeOptionId).toBe(USDT_RENT);
      expect(result.current.transaction.useAllAmount).toBe(false);
      expect(result.current.transaction.amount).toEqual(tenUsdtLessRentAndMargin(3_000_000));
    });

    it("gives the whole balance back when the pre-selection leaves the USDT rent", () => {
      const { result, rerender } = render({ offers: [usdtRent3Usd], initialTransaction: MAX });

      rerender({ offers: [usdtRent3Usd, trxRent2Usd] });

      expect(result.current.selection.selectedFeeOptionId).toBe(TRX_RENT);
      expect(result.current.transaction.amount).toEqual(TEN_USDT);
    });

    it("moves to the USDT rent that Max makes affordable, and snaps to its own Max", () => {
      const { result } = render({
        offers: [usdtRent3Usd, trxRent4Usd],
        initialTransaction: transactionOf(9_000_000),
      });
      expect(result.current.selection.selectedFeeOptionId).toBe(TRX_RENT);

      act(() => result.current.pressMax());

      expect(result.current.selection.selectedFeeOptionId).toBe(USDT_RENT);
      expect(result.current.transaction.amount).toEqual(tenUsdtLessRentAndMargin(3_000_000));
    });

    it("stays on a cheapest USDT rent that outgrows its margin while TRX is payable", () => {
      const { result, rerender } = render({
        offers: [usdtRent3Usd, trxRent4Usd],
        initialTransaction: MAX,
      });

      rerender({ offers: [offer(USDT_RENT, 3_500_000n), trxRent4Usd] });

      expect(result.current.selection.selectedFeeOptionId).toBe(USDT_RENT);
      expect(result.current.transaction.amount).toEqual(tenUsdtLessRentAndMargin(3_500_000));
    });

    it("settles on the new Max when the pre-selected USDT rent outgrows its margin", () => {
      const props = { initialTransaction: MAX, mainAccount: NO_TRX };
      const { result, rerender } = render({ ...props, offers: [usdtRent3Usd] });

      rerender({ ...props, offers: [usdtRent4Usd] });

      expect(result.current.selection.selectedFeeOptionId).toBe(USDT_RENT);
      expect(result.current.transaction.amount).toEqual(tenUsdtLessRentAndMargin(4_000_000));
    });
  });
});
