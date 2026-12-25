import { renderHook, act } from "@tests/test-renderer";
import { useCountervaluesState } from "@features/platform-market-countervalues";
import { calculate, CounterValuePairKeySchema } from "@domain/entity-market-countervalues";
import {
  getCurrencyPortfolio,
  getCurrentBalanceCountervalueChange,
} from "@ledgerhq/live-common/portfolio/portfolio";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { useMarketDayChangeByCurrencyId } from "@features/platform-aggregated-assets";
import { BASIC_REFETCH, REFETCH_TIME_ONE_MINUTE } from "@ledgerhq/live-common/market/utils/timers";
import { Asset } from "~/types/asset";
import { usePrecomputedAssetListData } from "../usePrecomputedAssetListData";
import { bitcoin, ethereum, createCryptoAsset } from "./shared";

jest.mock("@features/platform-market-countervalues", () => ({
  ...jest.requireActual("@features/platform-market-countervalues"),
  useCountervaluesState: jest.fn(),
}));

jest.mock("@features/platform-aggregated-assets", () => ({
  ...jest.requireActual("@features/platform-aggregated-assets"),
  useMarketDayChangeByCurrencyId: jest.fn(),
}));

jest.mock("@domain/entity-market-countervalues", () => ({
  ...jest.requireActual("@domain/entity-market-countervalues"),
  calculate: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/portfolio/portfolio", () => ({
  ...jest.requireActual("@ledgerhq/live-common/portfolio/portfolio"),
  getCurrencyPortfolio: jest.fn(),
  getCurrentBalanceCountervalueChange: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/currencies/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/currencies/index"),
  formatCurrencyUnit: jest.fn(),
}));

const mockedUseCountervaluesState = jest.mocked(useCountervaluesState);
const mockedCalculate = jest.mocked(calculate);
const mockedGetCurrencyPortfolio = jest.mocked(getCurrencyPortfolio);
const mockedGetCurrentBalanceChange = jest.mocked(getCurrentBalanceCountervalueChange);
const mockedFormatCurrencyUnit = jest.mocked(formatCurrencyUnit);
const mockedUseMarketDayChange = jest.mocked(useMarketDayChangeByCurrencyId);

const mockState: ReturnType<typeof useCountervaluesState> = { data: {}, status: {}, cache: {} };

const makePortfolio = (percentage: number | null) =>
  ({
    countervalueChange: { percentage, value: 0 },
    cryptoChange: { value: 0, percentage: null },
    history: [],
    countervalueAvailable: true,
    histories: [],
    accounts: [],
    range: "day",
  }) as ReturnType<typeof getCurrencyPortfolio>;

describe("usePrecomputedAssetListData", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseCountervaluesState.mockReturnValue(mockState);
    mockedCalculate.mockReturnValue(5000000);
    mockedFormatCurrencyUnit.mockReturnValue("$50,000.00");
    mockedGetCurrencyPortfolio.mockReturnValue(makePortfolio(0.035));
    mockedGetCurrentBalanceChange.mockReturnValue({ value: 0, percentage: null });
    mockedUseMarketDayChange.mockReturnValue(new Map());
  });

  describe("unchanged balance over the day", () => {
    const flatPortfolio = {
      ...makePortfolio(0.035),
      history: [
        { date: new Date(0), value: 1, countervalue: 50000 },
        { date: new Date(1), value: 1, countervalue: 50000 },
      ],
    } as ReturnType<typeof getCurrencyPortfolio>;

    it("looks up the market of every held currency, refreshed while focused", () => {
      const btcAccount = genAccount("btc-held", { currency: getCryptoCurrencyById("bitcoin") });
      const assets: Asset[] = [
        { ...createCryptoAsset(bitcoin, 100_000), accounts: [btcAccount] },
        { ...createCryptoAsset(ethereum, 0), accounts: [] },
      ];

      renderHook(() => usePrecomputedAssetListData(assets));

      expect(mockedUseMarketDayChange).toHaveBeenCalledWith(
        expect.objectContaining({
          currencyIds: [bitcoin.id],
          product: "llm",
          pollingInterval: REFETCH_TIME_ONE_MINUTE * BASIC_REFETCH,
          skipPollingIfUnfocused: true,
        }),
      );
    });

    it("uses the market 24h change", () => {
      mockedGetCurrencyPortfolio.mockReturnValue(flatPortfolio);
      mockedUseMarketDayChange.mockReturnValue(new Map([[bitcoin.id, 2]]));
      const btcAccount = genAccount("btc-flat", { currency: getCryptoCurrencyById("bitcoin") });
      const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 100_000), accounts: [btcAccount] }];

      const { result } = renderHook(() => usePrecomputedAssetListData(assets));

      expect(result.current.get(bitcoin.id)?.countervalueChange?.percentage).toBeCloseTo(0.02);
    });

    it("keeps the portfolio change when the market change is missing", () => {
      mockedGetCurrencyPortfolio.mockReturnValue(flatPortfolio);
      const btcAccount = genAccount("btc-flat", { currency: getCryptoCurrencyById("bitcoin") });
      const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 100_000), accounts: [btcAccount] }];

      const { result } = renderHook(() => usePrecomputedAssetListData(assets));

      expect(result.current.get(bitcoin.id)?.countervalueChange?.percentage).toBe(0.035);
    });

    it("keeps the portfolio change when the balance changed", () => {
      mockedGetCurrencyPortfolio.mockReturnValue({
        ...flatPortfolio,
        history: [
          { date: new Date(0), value: 0.5, countervalue: 25000 },
          { date: new Date(1), value: 1, countervalue: 50000 },
        ],
      } as ReturnType<typeof getCurrencyPortfolio>);
      mockedUseMarketDayChange.mockReturnValue(new Map([[bitcoin.id, 2]]));
      const btcAccount = genAccount("btc-flat", { currency: getCryptoCurrencyById("bitcoin") });
      const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 100_000), accounts: [btcAccount] }];

      const { result } = renderHook(() => usePrecomputedAssetListData(assets));

      expect(result.current.get(bitcoin.id)?.countervalueChange?.percentage).toBe(0.035);
    });
  });

  it("should batch-compute data with a single countervalues subscription", () => {
    const btcAccount = genAccount("btc", { currency: getCryptoCurrencyById("bitcoin") });
    const ethAccount = genAccount("eth", { currency: getCryptoCurrencyById("ethereum") });

    const assets: Asset[] = [
      { ...createCryptoAsset(bitcoin, 100_000), accounts: [btcAccount] },
      { ...createCryptoAsset(ethereum, 200_000), accounts: [ethAccount] },
    ];

    const { result } = renderHook(() => usePrecomputedAssetListData(assets));

    expect(mockedUseCountervaluesState).toHaveBeenCalledTimes(1);
    expect(mockedCalculate).toHaveBeenCalledTimes(2);
    expect(mockedGetCurrencyPortfolio).toHaveBeenCalledTimes(2);

    const btcData = result.current.get(bitcoin.id);
    expect(btcData).toBeDefined();
    expect(btcData?.formattedCounterValue).toBe("$50,000.00");
    expect(btcData?.countervalueChange).toEqual({ percentage: 0.035, value: 0 });

    const ethData = result.current.get(ethereum.id);
    expect(ethData).toBeDefined();
  });

  it("should always pass 'day' as the range to getCurrencyPortfolio regardless of global time range", () => {
    const btcAccount = genAccount("btc-range", { currency: getCryptoCurrencyById("bitcoin") });

    const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 100_000), accounts: [btcAccount] }];

    renderHook(() => usePrecomputedAssetListData(assets));

    expect(mockedGetCurrencyPortfolio).toHaveBeenCalledWith(
      [btcAccount],
      "day",
      mockState,
      expect.objectContaining({ ticker: "USD" }),
    );
  });

  it("should preserve stable references when computed data has not changed", () => {
    const assets: Asset[] = [createCryptoAsset(bitcoin, 100_000)];

    const { result, rerender } = renderHook(() => usePrecomputedAssetListData(assets));

    const firstRef = result.current.get(bitcoin.id);
    expect(firstRef).toBeDefined();

    rerender({});

    const secondRef = result.current.get(bitcoin.id);
    expect(secondRef).toBe(firstRef);
  });

  it("should update reference when computed data changes after throttle", () => {
    jest.useFakeTimers();
    const assets: Asset[] = [createCryptoAsset(bitcoin, 100_000)];

    const { result, rerender } = renderHook(() => usePrecomputedAssetListData(assets));

    const firstRef = result.current.get(bitcoin.id);

    mockedCalculate.mockReturnValue(6000000);
    const newState: ReturnType<typeof useCountervaluesState> = {
      data: { [CounterValuePairKeySchema.parse("USD bitcoin")]: new Map() },
      status: {},
      cache: {},
    };
    mockedUseCountervaluesState.mockReturnValue(newState);
    rerender({});

    const midRef = result.current.get(bitcoin.id);
    expect(midRef?.formattedCounterValue).toBe("$50,000.00");

    act(() => {
      jest.advanceTimersByTime(5_000);
    });

    const secondRef = result.current.get(bitcoin.id);
    expect(secondRef).not.toBe(firstRef);
    expect(secondRef?.formattedCounterValue).toBe("$60,000.00");

    jest.useRealTimers();
  });

  it("should return null countervalueChange for placeholder assets", () => {
    const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 0), isPlaceholder: true }];

    const { result } = renderHook(() => usePrecomputedAssetListData(assets));

    const data = result.current.get(bitcoin.id);
    expect(data?.countervalueChange).toBeNull();
    expect(mockedGetCurrencyPortfolio).not.toHaveBeenCalled();
  });

  it("should skip portfolio computation for assets with no accounts", () => {
    const assets: Asset[] = [createCryptoAsset(bitcoin, 100_000)];

    const { result } = renderHook(() => usePrecomputedAssetListData(assets));

    expect(mockedGetCurrencyPortfolio).not.toHaveBeenCalled();
    expect(result.current.get(bitcoin.id)?.countervalueChange).toBeNull();
  });

  it("should return null countervalue when calculate returns undefined", () => {
    mockedCalculate.mockReturnValue(undefined);
    const assets: Asset[] = [createCryptoAsset(bitcoin, 100_000)];

    const { result } = renderHook(() => usePrecomputedAssetListData(assets));

    expect(result.current.get(bitcoin.id)?.formattedCounterValue).toBeNull();
  });

  it("uses the pre-computed countervalue when present and skips calculate", () => {
    const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 100_000), countervalue: 42_000 }];

    const { result } = renderHook(() => usePrecomputedAssetListData(assets));

    expect(mockedCalculate).not.toHaveBeenCalled();
    expect(result.current.get(bitcoin.id)?.formattedCounterValue).toBe("$420.00");
  });

  it("falls back to calculate when countervalue is not set", () => {
    const assets: Asset[] = [createCryptoAsset(bitcoin, 100_000)];

    renderHook(() => usePrecomputedAssetListData(assets));

    expect(mockedCalculate).toHaveBeenCalledTimes(1);
  });

  it("should pass through negative countervalueChange", () => {
    const btcAccount = genAccount("btc-neg", { currency: getCryptoCurrencyById("bitcoin") });
    mockedGetCurrencyPortfolio.mockReturnValue(makePortfolio(-0.012));

    const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 100_000), accounts: [btcAccount] }];

    const { result } = renderHook(() => usePrecomputedAssetListData(assets));

    expect(result.current.get(bitcoin.id)?.countervalueChange).toEqual({
      percentage: -0.012,
      value: 0,
    });
  });

  it("should pass through zero countervalueChange", () => {
    const btcAccount = genAccount("btc-zero", { currency: getCryptoCurrencyById("bitcoin") });
    mockedGetCurrencyPortfolio.mockReturnValue(makePortfolio(0));

    const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 100_000), accounts: [btcAccount] }];

    const { result } = renderHook(() => usePrecomputedAssetListData(assets));

    expect(result.current.get(bitcoin.id)?.countervalueChange).toEqual({
      percentage: 0,
      value: 0,
    });
  });

  it("should return an empty map when assets is empty", () => {
    const { result } = renderHook(() => usePrecomputedAssetListData([]));

    expect(result.current.size).toBe(0);
    expect(mockedCalculate).not.toHaveBeenCalled();
    expect(mockedGetCurrencyPortfolio).not.toHaveBeenCalled();
  });

  describe("1D price fallback", () => {
    it("uses the local price change for positive-balance assets when the portfolio change is unavailable", () => {
      const btcAccount = genAccount("btc-mkt", { currency: getCryptoCurrencyById("bitcoin") });
      mockedGetCurrencyPortfolio.mockReturnValue(makePortfolio(null));
      mockedGetCurrentBalanceChange.mockReturnValue({ value: 12, percentage: 0.012 });
      const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 100_000), accounts: [btcAccount] }];

      const { result } = renderHook(() => usePrecomputedAssetListData(assets));

      expect(mockedGetCurrentBalanceChange).toHaveBeenCalledWith(
        [btcAccount],
        "day",
        mockState,
        expect.objectContaining({ ticker: "USD" }),
      );
      expect(result.current.get(bitcoin.id)?.countervalueChange).toEqual({
        value: 12,
        percentage: 0.012,
      });
    });

    it("returns a zero change for zero-amount assets instead of using the local price change", () => {
      const btcAccount = genAccount("btc-empty", { currency: getCryptoCurrencyById("bitcoin") });
      mockedGetCurrencyPortfolio.mockReturnValue(makePortfolio(null));
      mockedGetCurrentBalanceChange.mockReturnValue({ value: -12, percentage: -0.0159 });
      const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 0), accounts: [btcAccount] }];

      const { result } = renderHook(() => usePrecomputedAssetListData(assets));

      expect(mockedGetCurrencyPortfolio).not.toHaveBeenCalled();
      expect(mockedGetCurrentBalanceChange).not.toHaveBeenCalled();
      expect(result.current.get(bitcoin.id)?.countervalueChange).toEqual({
        value: 0,
        percentage: 0,
      });
    });

    it("returns a zero change for positive-amount assets with a zero countervalue", () => {
      const btcAccount = genAccount("btc-zero-countervalue", {
        currency: getCryptoCurrencyById("bitcoin"),
      });
      mockedCalculate.mockReturnValue(0);
      mockedGetCurrencyPortfolio.mockReturnValue(makePortfolio(null));
      mockedGetCurrentBalanceChange.mockReturnValue({ value: -12, percentage: -0.0159 });
      const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 1), accounts: [btcAccount] }];

      const { result } = renderHook(() => usePrecomputedAssetListData(assets));

      expect(mockedGetCurrencyPortfolio).not.toHaveBeenCalled();
      expect(mockedGetCurrentBalanceChange).not.toHaveBeenCalled();
      expect(result.current.get(bitcoin.id)?.countervalueChange).toEqual({
        value: 0,
        percentage: 0,
      });
    });

    it("keeps the portfolio change when it is available", () => {
      const btcAccount = genAccount("btc-held", { currency: getCryptoCurrencyById("bitcoin") });
      mockedGetCurrencyPortfolio.mockReturnValue(makePortfolio(0.035));
      const assets: Asset[] = [{ ...createCryptoAsset(bitcoin, 100_000), accounts: [btcAccount] }];

      const { result } = renderHook(() => usePrecomputedAssetListData(assets));

      expect(mockedGetCurrentBalanceChange).not.toHaveBeenCalled();
      expect(result.current.get(bitcoin.id)?.countervalueChange).toEqual({
        percentage: 0.035,
        value: 0,
      });
    });
  });

  it("should clean up removed currencies from cache", () => {
    const btcAsset = createCryptoAsset(bitcoin, 100_000);
    const ethAsset = createCryptoAsset(ethereum, 200_000);

    let assets = [btcAsset, ethAsset];
    const { result, rerender } = renderHook(() => usePrecomputedAssetListData(assets));

    expect(result.current.has(bitcoin.id)).toBe(true);
    expect(result.current.has(ethereum.id)).toBe(true);

    assets = [btcAsset];
    rerender({});

    expect(result.current.has(bitcoin.id)).toBe(true);
    expect(result.current.has(ethereum.id)).toBe(false);
  });
});
