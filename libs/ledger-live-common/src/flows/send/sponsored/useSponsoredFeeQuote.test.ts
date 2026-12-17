/**
 * @jest-environment jsdom
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import BigNumber from "bignumber.js";
import type { Account, TokenAccount } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { SponsoredEligibility } from "./types";
import type {
  SponsoredCoinApi,
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";
import { USDT_CONTRACT, USDT_FEE_ASSET as USDT_ASSET } from "./fixtures/usdt";
import {
  QUOTE_LIFETIME_MS,
  QUOTE_REFRESH_MS,
  QUOTE_TIMEOUT_MS,
  isOfferLive,
  useSponsoredFeeQuote,
  type SponsoredFeeQuoteResult,
} from "./useSponsoredFeeQuote";

jest.mock("@features/platform-market-countervalues", () => ({
  useCalculateCountervalueCallback:
    () => (from: { units: { magnitude: number }[] }, value: BigNumber) =>
      value.shiftedBy(-from.units[0].magnitude),
}));

const tron = getCryptoCurrencyById("tron");
const TRX_ASSET: SponsoredFeeAsset = { type: "native", unit: tron.units[0] };

const usdtAccount = {
  type: "TokenAccount",
  id: "usdt",
  token: { contractAddress: USDT_CONTRACT, units: [{ name: "USDT", code: "USDT", magnitude: 6 }] },
} as unknown as TokenAccount;

const mainAccount: Account = {
  ...genAccount("tron", { currency: tron }),
  subAccounts: [usdtAccount],
};

const counterValueCurrency = getCryptoCurrencyById("bitcoin");

const USDT_OPTION = { id: "tronify", feeAsset: USDT_ASSET };
const TRX_OPTION = { id: "tronify-trx", feeAsset: TRX_ASSET };
const STANDARD_OPTION = { id: "standard", feeAsset: { type: "native" } };
const ALL_OPTIONS = [USDT_OPTION, TRX_OPTION, STANDARD_OPTION];

const quoteOf = (feeAsset: SponsoredFeeAsset, value: bigint): SponsoredFeeQuote => ({
  feeAsset,
  value,
  originalValue: 13_000_000n,
  networkFees: { rentPayment: 0n, transfer: 0n },
  topUp: { total: 0n, forPayment: 0n },
});
const usdtQuote = (value = 3_200_000n) => quoteOf(USDT_ASSET, value);
const trxQuote = (value = 2_000_000n) => quoteOf(TRX_ASSET, value);
const quoteById = (id: string) => Promise.resolve(id === "tronify-trx" ? trxQuote() : usdtQuote());

const makeSeam = (overrides: Partial<Record<keyof SponsoredCoinApi, unknown>> = {}) =>
  ({
    feeOptionId: "tronify",
    listFeeOptions: jest.fn().mockResolvedValue(ALL_OPTIONS),
    estimateSponsoredFeeQuote: jest.fn((_intent: unknown, id: string) => quoteById(id)),
    ...overrides,
  }) as unknown as SponsoredCoinApi;

const intent = { type: "send" };

type Props = { currentIntent: unknown; eligibility: SponsoredEligibility; refresh: boolean };

const render = (seam: SponsoredCoinApi | null, initial: Partial<Props> = {}) =>
  renderHook(
    ({ currentIntent, eligibility, refresh }: Props) =>
      useSponsoredFeeQuote({
        mainAccount,
        seam,
        intent: currentIntent,
        eligibility,
        refresh,
        counterValueCurrency,
      }),
    {
      initialProps: { currentIntent: intent, eligibility: "allowed", refresh: false, ...initial },
    },
  );

const offer = (result: { current: SponsoredFeeQuoteResult }, id: string) =>
  result.current.offers.find(o => o.id === id);

const states = (result: { current: SponsoredFeeQuoteResult }) =>
  Object.fromEntries(result.current.offers.map(o => [o.id, o.state]));

const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

describe("useSponsoredFeeQuote", () => {
  it("is unavailable without a seam", () => {
    const { result } = render(null);

    expect(result.current.available).toBe(false);
    expect(result.current.offers).toEqual([]);
    expect(result.current.loading).toBe(false);
  });

  it("offers every sponsored option in list order, each quoted for its own id", async () => {
    const seam = makeSeam();
    const { result } = render(seam);

    await waitFor(() => expect(states(result)).toEqual({ tronify: "live", "tronify-trx": "live" }));
    expect(result.current.offers.map(o => o.id)).toEqual(["tronify", "tronify-trx"]);
    expect(seam.estimateSponsoredFeeQuote).toHaveBeenCalledWith(intent, "tronify");
    expect(seam.estimateSponsoredFeeQuote).toHaveBeenCalledWith(intent, "tronify-trx");
    expect(seam.estimateSponsoredFeeQuote).not.toHaveBeenCalledWith(intent, "standard");
    expect(offer(result, "tronify")?.feeTokenAccount).toBe(usdtAccount);
    expect(offer(result, "tronify-trx")?.feeTokenAccount).toBeNull();
    expect(result.current.available).toBe(true);
    expect(result.current.loading).toBe(false);
  });

  it("values the native asset in the account's currency and a token in its own", async () => {
    const { result } = render(makeSeam());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.valueInFiat(TRX_ASSET, 2_000_000n)?.toString()).toBe("2");
    expect(result.current.valueInFiat(USDT_ASSET, 3_200_000n)?.toString()).toBe("3.2");
  });

  it("keeps the offers, waiting for quotes, while the intent rebuilds", async () => {
    const { result, rerender } = render(makeSeam());
    await waitFor(() => expect(result.current.loading).toBe(false));

    rerender({ currentIntent: null, eligibility: "allowed", refresh: false });

    expect(states(result)).toEqual({ tronify: "loading", "tronify-trx": "loading" });
    expect(result.current.available).toBe(true);
    expect(offer(result, "tronify")?.quote).toBeNull();
  });

  it("withdraws the offers when the intent build fails", () => {
    const seam = makeSeam();
    const { result, rerender } = renderHook(
      ({ intentFailed }) =>
        useSponsoredFeeQuote({
          mainAccount,
          seam,
          intent: null,
          intentFailed,
          eligibility: "allowed",
          refresh: false,
          counterValueCurrency,
        }),
      { initialProps: { intentFailed: false } },
    );
    rerender({ intentFailed: true });

    expect(result.current.available).toBe(false);
    expect(seam.listFeeOptions).not.toHaveBeenCalled();
  });

  it("keeps the newest intent's quotes when an older listing resolves last", async () => {
    let resolveOld: (value: unknown) => void = () => undefined;
    const listFeeOptions = jest
      .fn()
      .mockImplementationOnce(() => new Promise(resolve => (resolveOld = resolve)))
      .mockResolvedValue([USDT_OPTION]);
    const seam = makeSeam({ listFeeOptions });
    const { result, rerender } = render(seam);

    rerender({
      currentIntent: { type: "send", amount: 2 },
      eligibility: "allowed",
      refresh: false,
    });
    await waitFor(() => expect(states(result)).toEqual({ tronify: "live" }));
    await act(async () => resolveOld(ALL_OPTIONS));

    expect(seam.estimateSponsoredFeeQuote).toHaveBeenCalledTimes(1);
    expect(states(result)).toEqual({ tronify: "live" });
  });

  it("offers nothing and quotes nothing when only the standard option is listed", async () => {
    const seam = makeSeam({ listFeeOptions: jest.fn().mockResolvedValue([STANDARD_OPTION]) });
    const { result } = render(seam);

    await waitFor(() => expect(seam.listFeeOptions).toHaveBeenCalled());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.available).toBe(false);
    expect(seam.estimateSponsoredFeeQuote).not.toHaveBeenCalled();
  });

  it("withdraws every offer when a new intent's listing fails", async () => {
    const listFeeOptions = jest
      .fn()
      .mockResolvedValueOnce(ALL_OPTIONS)
      .mockRejectedValue(new Error("down"));
    const { result, rerender } = render(makeSeam({ listFeeOptions }));
    await waitFor(() => expect(result.current.loading).toBe(false));

    rerender({
      currentIntent: { type: "send", amount: 2 },
      eligibility: "allowed",
      refresh: false,
    });

    await waitFor(() =>
      expect(states(result)).toEqual({ tronify: "withdrawn", "tronify-trx": "withdrawn" }),
    );
    expect(result.current.available).toBe(false);
  });

  it("withdraws only the option whose first quote fails", async () => {
    const estimateSponsoredFeeQuote = jest.fn((_intent: unknown, id: string) =>
      id === "tronify-trx" ? Promise.reject(new Error("down")) : quoteById(id),
    );
    const { result } = render(makeSeam({ estimateSponsoredFeeQuote }));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(states(result)).toEqual({ tronify: "live", "tronify-trx": "withdrawn" });
    expect(result.current.available).toBe(true);
  });

  it("withdraws every offer when a new intent lists only the standard option", async () => {
    const listFeeOptions = jest
      .fn()
      .mockResolvedValueOnce(ALL_OPTIONS)
      .mockResolvedValue([STANDARD_OPTION]);
    const { result, rerender } = render(makeSeam({ listFeeOptions }));
    await waitFor(() => expect(result.current.loading).toBe(false));

    rerender({
      currentIntent: { type: "send", amount: 2 },
      eligibility: "allowed",
      refresh: false,
    });

    await waitFor(() =>
      expect(states(result)).toEqual({ tronify: "withdrawn", "tronify-trx": "withdrawn" }),
    );
    expect(result.current.available).toBe(false);
  });

  describe("refresh and expiry", () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const renderRefreshing = async (seam: SponsoredCoinApi) => {
      const rendered = render(seam, { refresh: true });
      await waitFor(() => expect(rendered.result.current.loading).toBe(false));
      return rendered;
    };

    it("re-quotes each offer every 30 s, keeping its quote until the next one lands", async () => {
      let resolveRefresh: (value: SponsoredFeeQuote) => void = () => undefined;
      const estimateSponsoredFeeQuote = jest
        .fn()
        .mockImplementationOnce(() => Promise.resolve(usdtQuote()))
        .mockImplementationOnce(() => new Promise(resolve => (resolveRefresh = resolve)));
      const seam = makeSeam({
        listFeeOptions: jest.fn().mockResolvedValue([USDT_OPTION]),
        estimateSponsoredFeeQuote,
      });
      const { result } = await renderRefreshing(seam);

      await advance(QUOTE_REFRESH_MS);
      expect(estimateSponsoredFeeQuote).toHaveBeenCalledTimes(2);
      expect(estimateSponsoredFeeQuote).toHaveBeenLastCalledWith(intent, "tronify");
      expect(offer(result, "tronify")?.quote?.value).toBe(3_200_000n);

      await act(async () => resolveRefresh(usdtQuote(3_300_000n)));
      expect(offer(result, "tronify")?.quote?.value).toBe(3_300_000n);
    });

    it("waits for a slow refresh before re-quoting, so an older price never lands last", async () => {
      let resolveRefresh: (value: SponsoredFeeQuote) => void = () => undefined;
      const estimateSponsoredFeeQuote = jest
        .fn()
        .mockImplementationOnce(() => Promise.resolve(usdtQuote()))
        .mockImplementationOnce(() => new Promise(resolve => (resolveRefresh = resolve)))
        .mockImplementation(() => Promise.resolve(usdtQuote(3_400_000n)));
      const seam = makeSeam({
        listFeeOptions: jest.fn().mockResolvedValue([USDT_OPTION]),
        estimateSponsoredFeeQuote,
      });
      const { result } = await renderRefreshing(seam);

      await advance(2 * QUOTE_REFRESH_MS);
      expect(estimateSponsoredFeeQuote).toHaveBeenCalledTimes(2);

      await act(async () => resolveRefresh(usdtQuote(3_300_000n)));
      expect(offer(result, "tronify")?.quote?.value).toBe(3_300_000n);

      await advance(QUOTE_REFRESH_MS);
      expect(estimateSponsoredFeeQuote).toHaveBeenCalledTimes(3);
      expect(offer(result, "tronify")?.quote?.value).toBe(3_400_000n);
    });

    it("keeps a quote whose refresh failed live until 60 s after it was fetched", async () => {
      const estimateSponsoredFeeQuote = jest
        .fn()
        .mockImplementationOnce(() => Promise.resolve(usdtQuote()))
        .mockImplementation(() => Promise.reject(new Error("down")));
      const seam = makeSeam({
        listFeeOptions: jest.fn().mockResolvedValue([USDT_OPTION]),
        estimateSponsoredFeeQuote,
      });
      const { result } = await renderRefreshing(seam);
      const expiresAt = offer(result, "tronify")!.quotedAt! + QUOTE_LIFETIME_MS;

      await advance(expiresAt - Date.now() - 1);
      expect(offer(result, "tronify")?.state).toBe("live");
      expect(offer(result, "tronify")?.quote?.value).toBe(3_200_000n);
      expect(isOfferLive(offer(result, "tronify")!)).toBe(true);

      await advance(1);
      expect(offer(result, "tronify")?.state).toBe("unavailable");
      expect(isOfferLive(offer(result, "tronify")!)).toBe(false);
    });

    it("expires at 60 s while its refresh is unresolved, then recovers when it lands", async () => {
      let resolveRefresh: (value: SponsoredFeeQuote) => void = () => undefined;
      const estimateSponsoredFeeQuote = jest
        .fn()
        .mockImplementationOnce(() => Promise.resolve(usdtQuote()))
        .mockImplementationOnce(() => new Promise(resolve => (resolveRefresh = resolve)));
      const seam = makeSeam({
        listFeeOptions: jest.fn().mockResolvedValue([USDT_OPTION]),
        estimateSponsoredFeeQuote,
      });
      const { result } = await renderRefreshing(seam);

      await advance(QUOTE_LIFETIME_MS);
      expect(offer(result, "tronify")?.state).toBe("expired");

      await act(async () => resolveRefresh(usdtQuote(3_300_000n)));
      expect(offer(result, "tronify")).toMatchObject({
        state: "live",
        quote: { value: 3_300_000n },
      });
    });

    it("has no price for one offer while its sibling stays live", async () => {
      let trxCalls = 0;
      const estimateSponsoredFeeQuote = jest.fn((_intent: unknown, id: string) => {
        if (id !== "tronify-trx") return quoteById(id);
        trxCalls += 1;
        return trxCalls === 1 ? quoteById(id) : Promise.reject(new Error("down"));
      });
      const { result } = await renderRefreshing(makeSeam({ estimateSponsoredFeeQuote }));

      await advance(QUOTE_LIFETIME_MS);

      expect(states(result)).toEqual({ tronify: "live", "tronify-trx": "unavailable" });
    });

    it("goes on re-quoting an offer without a price, which turns live again", async () => {
      const estimateSponsoredFeeQuote = jest
        .fn()
        .mockImplementationOnce(() => Promise.resolve(usdtQuote()))
        .mockImplementationOnce(() => Promise.reject(new Error("down")))
        .mockImplementationOnce(() => Promise.reject(new Error("down")))
        .mockImplementation(() => Promise.resolve(usdtQuote(3_500_000n)));
      const seam = makeSeam({
        listFeeOptions: jest.fn().mockResolvedValue([USDT_OPTION]),
        estimateSponsoredFeeQuote,
      });
      const { result } = await renderRefreshing(seam);
      const expiresAt = offer(result, "tronify")!.quotedAt! + QUOTE_LIFETIME_MS;
      await advance(QUOTE_REFRESH_MS);
      await advance(QUOTE_REFRESH_MS);
      await advance(Math.max(0, expiresAt - Date.now()));
      expect(offer(result, "tronify")?.state).toBe("unavailable");

      await advance(QUOTE_REFRESH_MS);

      expect(offer(result, "tronify")).toMatchObject({
        state: "live",
        quote: { value: 3_500_000n },
      });
    });

    describe("an offer past its lifetime", () => {
      const pendingQuote = () => new Promise<SponsoredFeeQuote>(() => undefined);
      const failedQuote = () => Promise.reject(new Error("down"));

      /** Quotes once, then answers every re-quote with `answer` until it is set again. */
      const seamRequoting = (
        answer: () => Promise<SponsoredFeeQuote>,
        listFeeOptions = jest.fn().mockResolvedValue([USDT_OPTION]),
      ) => {
        const requote = { answer };
        const estimateSponsoredFeeQuote = jest
          .fn()
          .mockImplementationOnce(() => Promise.resolve(usdtQuote()))
          .mockImplementation(() => requote.answer());
        return { seam: makeSeam({ listFeeOptions, estimateSponsoredFeeQuote }), requote };
      };
      const refreshing = (refresh: boolean): Props => ({
        currentIntent: intent,
        eligibility: "allowed",
        refresh,
      });
      const expiryOf = (result: { current: SponsoredFeeQuoteResult }) =>
        offer(result, "tronify")!.quotedAt! + QUOTE_LIFETIME_MS;
      const passExpiry = async (result: { current: SponsoredFeeQuoteResult }) => {
        const expiresAt = expiryOf(result);
        await advance(QUOTE_REFRESH_MS);
        await advance(expiresAt - Date.now());
      };

      it("is re-quoted as soon as it expires, without waiting for the next refresh", async () => {
        const { seam, requote } = seamRequoting(failedQuote);
        const { result, rerender } = render(seam);
        await waitFor(() => expect(result.current.loading).toBe(false));
        const expiresAt = expiryOf(result);
        await advance(QUOTE_LIFETIME_MS / 4);
        rerender(refreshing(true));
        await advance(QUOTE_REFRESH_MS);
        expect(seam.estimateSponsoredFeeQuote).toHaveBeenCalledTimes(2);

        requote.answer = () => Promise.resolve(usdtQuote(3_500_000n));
        await advance(expiresAt - Date.now());

        expect(seam.estimateSponsoredFeeQuote).toHaveBeenCalledTimes(3);
        expect(offer(result, "tronify")).toMatchObject({
          state: "live",
          quote: { value: 3_500_000n },
        });
      });

      it("waits 5 s for a hanging re-quote, then has no price", async () => {
        const { result } = await renderRefreshing(seamRequoting(pendingQuote).seam);

        await advance(expiryOf(result) + QUOTE_TIMEOUT_MS - 1 - Date.now());
        expect(offer(result, "tronify")?.state).toBe("expired");

        await advance(1);
        expect(offer(result, "tronify")?.state).toBe("unavailable");
      });

      it("waits 5 s from the moment the expiry is noticed, however late", async () => {
        const { result } = await renderRefreshing(seamRequoting(pendingQuote).seam);

        jest.setSystemTime(expiryOf(result) + QUOTE_LIFETIME_MS);
        await advance(QUOTE_LIFETIME_MS);
        expect(offer(result, "tronify")?.state).toBe("expired");

        await advance(QUOTE_TIMEOUT_MS);
        expect(offer(result, "tronify")?.state).toBe("unavailable");
      });

      it("is re-quoted at once even while the list of a failed refresh hangs", async () => {
        const listFeeOptions = jest
          .fn()
          .mockResolvedValueOnce([USDT_OPTION])
          .mockImplementation(() => new Promise(() => undefined));
        const { seam, requote } = seamRequoting(failedQuote, listFeeOptions);
        const { result, rerender } = render(seam);
        await waitFor(() => expect(result.current.loading).toBe(false));
        const expiresAt = expiryOf(result);
        await advance(QUOTE_LIFETIME_MS / 4);
        rerender(refreshing(true));
        await advance(QUOTE_REFRESH_MS);
        expect(listFeeOptions).toHaveBeenCalledTimes(2);

        requote.answer = () => Promise.resolve(usdtQuote(3_500_000n));
        await advance(expiresAt - Date.now());

        expect(offer(result, "tronify")).toMatchObject({
          state: "live",
          quote: { value: 3_500_000n },
        });
      });

      it("has no price, yet stays offered, when only the standard option is listed", async () => {
        const listFeeOptions = jest
          .fn()
          .mockResolvedValueOnce([USDT_OPTION])
          .mockResolvedValue([STANDARD_OPTION]);
        const { result } = await renderRefreshing(seamRequoting(failedQuote, listFeeOptions).seam);

        await passExpiry(result);

        expect(offer(result, "tronify")?.state).toBe("unavailable");
        expect(result.current.available).toBe(true);
      });

      it("doesn't wait again for the refreshes that follow", async () => {
        const { seam, requote } = seamRequoting(failedQuote);
        const { result } = await renderRefreshing(seam);
        await passExpiry(result);
        const calls = jest.mocked(seam.estimateSponsoredFeeQuote).mock.calls.length;

        requote.answer = pendingQuote;
        await advance(QUOTE_REFRESH_MS);

        expect(seam.estimateSponsoredFeeQuote).toHaveBeenCalledTimes(calls + 1);
        expect(offer(result, "tronify")?.state).toBe("unavailable");
      });

      it("is re-quoted at once when refresh turns back on, waiting 5 s from then", async () => {
        const { seam } = seamRequoting(pendingQuote);
        const { result, rerender } = render(seam);
        await waitFor(() => expect(result.current.loading).toBe(false));
        await advance(2 * QUOTE_LIFETIME_MS);

        rerender(refreshing(true));
        await advance(0);
        expect(seam.estimateSponsoredFeeQuote).toHaveBeenCalledTimes(2);

        await advance(QUOTE_TIMEOUT_MS - 1);
        expect(offer(result, "tronify")?.state).toBe("expired");

        await advance(1);
        expect(offer(result, "tronify")?.state).toBe("unavailable");
      });

      it("waits again for a price when refresh turns off and on", async () => {
        const { seam, requote } = seamRequoting(failedQuote);
        const { result, rerender } = await renderRefreshing(seam);
        await passExpiry(result);
        expect(offer(result, "tronify")?.state).toBe("unavailable");

        requote.answer = pendingQuote;
        rerender(refreshing(false));
        rerender(refreshing(true));

        expect(offer(result, "tronify")?.state).toBe("expired");
      });

      it("restarts the wait when refresh comes back long after the offer expired", async () => {
        const { result, rerender } = await renderRefreshing(seamRequoting(pendingQuote).seam);
        await passExpiry(result);
        expect(offer(result, "tronify")?.state).toBe("expired");
        rerender(refreshing(false));
        await advance(2 * QUOTE_TIMEOUT_MS);

        rerender(refreshing(true));
        await advance(0);
        await advance(QUOTE_TIMEOUT_MS - 1);
        expect(offer(result, "tronify")?.state).toBe("expired");

        await advance(1);
        expect(offer(result, "tronify")?.state).toBe("unavailable");
      });

      it("waits for the new quote after an edit", async () => {
        const { seam, requote } = seamRequoting(failedQuote);
        const { result, rerender } = await renderRefreshing(seam);
        await passExpiry(result);
        expect(offer(result, "tronify")?.state).toBe("unavailable");

        requote.answer = pendingQuote;
        rerender({ ...refreshing(true), currentIntent: { type: "send", amount: 2 } });
        await advance(0);

        expect(offer(result, "tronify")?.state).toBe("loading");
      });

      it("isn't timed out while the intent rebuilds", async () => {
        const { result, rerender } = await renderRefreshing(seamRequoting(pendingQuote).seam);
        await passExpiry(result);
        expect(offer(result, "tronify")?.state).toBe("expired");

        rerender({ ...refreshing(true), currentIntent: null });
        await advance(QUOTE_TIMEOUT_MS);

        expect(offer(result, "tronify")?.state).toBe("loading");
      });
    });

    describe("a first quote that hangs", () => {
      const hangingQuote = () => new Promise<SponsoredFeeQuote>(() => undefined);

      /** Answers the first quote with `first`, every later one with a 3.5 USDT quote. */
      const renderFirstQuote = async (first: () => Promise<SponsoredFeeQuote>) => {
        const seam = makeSeam({
          listFeeOptions: jest.fn().mockResolvedValue([USDT_OPTION]),
          estimateSponsoredFeeQuote: jest
            .fn()
            .mockImplementationOnce(first)
            .mockImplementation(() => Promise.resolve(usdtQuote(3_500_000n))),
        });
        const rendered = render(seam, { refresh: true });
        await advance(0);
        return { seam, ...rendered };
      };
      const passWaitThenRefresh = async () => {
        await advance(QUOTE_TIMEOUT_MS);
        await advance(QUOTE_REFRESH_MS - QUOTE_TIMEOUT_MS);
      };

      it("is waited for 5 s, then has no price, yet stays offered", async () => {
        const { result } = await renderFirstQuote(hangingQuote);

        await advance(QUOTE_TIMEOUT_MS - 1);
        expect(offer(result, "tronify")?.state).toBe("loading");

        await advance(1);
        expect(offer(result, "tronify")?.state).toBe("unavailable");
        expect(result.current.available).toBe(true);
      });

      it("still turns the offer live when it lands after the wait", async () => {
        let land: (quote: SponsoredFeeQuote) => void = () => undefined;
        const { result } = await renderFirstQuote(() => new Promise(resolve => (land = resolve)));
        await advance(QUOTE_TIMEOUT_MS);

        await act(async () => land(usdtQuote(3_300_000n)));

        expect(offer(result, "tronify")).toMatchObject({
          state: "live",
          quote: { value: 3_300_000n },
        });
      });

      it("is asked again with the next refresh", async () => {
        const { result } = await renderFirstQuote(hangingQuote);

        await passWaitThenRefresh();

        expect(offer(result, "tronify")).toMatchObject({
          state: "live",
          quote: { value: 3_500_000n },
        });
      });

      it("is asked again at once when refresh turns back on", async () => {
        const { seam, result, rerender } = await renderFirstQuote(hangingQuote);
        await advance(QUOTE_TIMEOUT_MS);

        rerender({ currentIntent: intent, eligibility: "allowed", refresh: false });
        rerender({ currentIntent: intent, eligibility: "allowed", refresh: true });
        await advance(0);

        expect(seam.estimateSponsoredFeeQuote).toHaveBeenCalledTimes(2);
        expect(offer(result, "tronify")?.state).toBe("live");
      });

      it("withdraws the offer when it fails late, with no quote since", async () => {
        let fail: (error: Error) => void = () => undefined;
        const { result } = await renderFirstQuote(
          () => new Promise((_, reject) => (fail = reject)),
        );
        await advance(QUOTE_TIMEOUT_MS);

        await act(async () => fail(new Error("down")));

        expect(offer(result, "tronify")?.state).toBe("withdrawn");
      });

      it("keeps the quote a refresh brought when it fails late", async () => {
        let fail: (error: Error) => void = () => undefined;
        const { result } = await renderFirstQuote(
          () => new Promise((_, reject) => (fail = reject)),
        );
        await passWaitThenRefresh();

        await act(async () => fail(new Error("down")));

        expect(offer(result, "tronify")?.state).toBe("live");
      });
    });

    it("neither re-quotes nor expires while refresh is off", async () => {
      const seam = makeSeam({ listFeeOptions: jest.fn().mockResolvedValue([USDT_OPTION]) });
      const { result } = render(seam);
      await waitFor(() => expect(result.current.loading).toBe(false));

      await advance(3 * QUOTE_LIFETIME_MS);

      expect(seam.estimateSponsoredFeeQuote).toHaveBeenCalledTimes(1);
      expect(offer(result, "tronify")?.state).toBe("live");
    });

    it("only ages an offer when a failed refresh lists only the standard option", async () => {
      const listFeeOptions = jest
        .fn()
        .mockResolvedValueOnce([USDT_OPTION])
        .mockResolvedValue([STANDARD_OPTION]);
      const estimateSponsoredFeeQuote = jest
        .fn()
        .mockImplementationOnce(() => Promise.resolve(usdtQuote()))
        .mockImplementation(() => Promise.reject(new Error("down")));
      const { result } = await renderRefreshing(
        makeSeam({ listFeeOptions, estimateSponsoredFeeQuote }),
      );

      await advance(QUOTE_REFRESH_MS);

      expect(listFeeOptions).toHaveBeenCalledTimes(2);
      expect(offer(result, "tronify")?.state).toBe("live");
    });

    it("withdraws an option the list drops while another is still offered", async () => {
      const listFeeOptions = jest
        .fn()
        .mockResolvedValueOnce(ALL_OPTIONS)
        .mockResolvedValue([USDT_OPTION, STANDARD_OPTION]);
      const estimateSponsoredFeeQuote = jest.fn((_intent: unknown, id: string) =>
        id === "tronify-trx" && estimateSponsoredFeeQuote.mock.calls.length > 2
          ? Promise.reject(new Error("disabled"))
          : quoteById(id),
      );
      const { result } = await renderRefreshing(
        makeSeam({ listFeeOptions, estimateSponsoredFeeQuote }),
      );

      await advance(QUOTE_REFRESH_MS);

      expect(states(result)).toEqual({ tronify: "live", "tronify-trx": "withdrawn" });
    });
  });

  describe("the eligibility gate", () => {
    it.each(["pending", "blocked", "notApplicable"] as const)(
      "offers nothing and requests no quote while %s",
      async eligibility => {
        const seam = makeSeam();
        const { result } = render(seam, { eligibility });

        await act(async () => {});
        expect(seam.listFeeOptions).not.toHaveBeenCalled();
        expect(seam.estimateSponsoredFeeQuote).not.toHaveBeenCalled();
        expect(result.current.available).toBe(false);
        expect(result.current.loading).toBe(false);
      },
    );

    it("quotes as soon as the check allows", async () => {
      const seam = makeSeam();
      const { result, rerender } = render(seam, { eligibility: "pending" });
      await act(async () => {});
      expect(seam.estimateSponsoredFeeQuote).not.toHaveBeenCalled();

      rerender({ currentIntent: intent, eligibility: "allowed", refresh: false });

      await waitFor(() => expect(offer(result, "tronify")?.state).toBe("live"));
      expect(result.current.available).toBe(true);
    });

    it("withdraws every offer if the user turns out blocked", async () => {
      const { result, rerender } = render(makeSeam());
      await waitFor(() => expect(result.current.loading).toBe(false));

      rerender({ currentIntent: intent, eligibility: "blocked", refresh: false });

      expect(result.current.available).toBe(false);
      expect(result.current.offers.every(o => o.quote === null)).toBe(true);
    });
  });
});
