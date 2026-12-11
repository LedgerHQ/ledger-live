import { track } from "@shared/analytics";
import { act, renderHook } from "@tests/test-renderer";
import { type CryptoCurrency, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { DistributionResult } from "@ledgerhq/live-common/portfolio/useAssetDistribution";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import type { DistributionItem } from "@ledgerhq/types-live";
import { useDistribution } from "~/actions/general";
import { State } from "~/reducers/types";
import { useAllocationCardViewModel } from "../useAllocationCardViewModel";

jest.mock("~/actions/general", () => ({
  useDistribution: jest.fn(),
}));

const mockUseDistribution = jest.mocked(useDistribution);

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");
const cardano = getCryptoCurrencyById("cardano");
const polkadot = getCryptoCurrencyById("polkadot");
const litecoin = getCryptoCurrencyById("litecoin");
const dogecoin = getCryptoCurrencyById("dogecoin");

function distributionRow(
  currency: CryptoCurrency | TokenCurrency,
  distribution: number,
): DistributionItem {
  return { currency, distribution, amount: 1, accounts: [] };
}

function mockDistribution(list: DistributionItem[]) {
  const result: DistributionResult = {
    isAvailable: true,
    showFirst: list.length,
    sum: list.length,
    list,
    isLoading: false,
  };
  mockUseDistribution.mockReturnValue(result);
}

const renderViewModel = (onPress = jest.fn(), overrideInitialState?: (state: State) => State) =>
  renderHook(() => useAllocationCardViewModel("Analytics", onPress), { overrideInitialState });

describe("useAllocationCardViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("tracks the press and forwards it", () => {
    mockDistribution([distributionRow(bitcoin, 1)]);
    const onPress = jest.fn();
    const { result } = renderViewModel(onPress);

    act(() => result.current.onPress());

    expect(track).toHaveBeenCalledWith("analytics_clicked", {
      analytics: "Allocations",
      page: "Analytics",
    });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("labels each segment with the ticker of its asset", () => {
    mockDistribution([distributionRow(bitcoin, 0.6), distributionRow(ethereum, 0.4)]);

    const { result } = renderViewModel();

    expect(result.current.segments.map(({ label }) => label)).toEqual(["BTC", "ETH"]);
  });

  it("keeps every asset that is above 0.1%", () => {
    mockDistribution([
      distributionRow(bitcoin, 0.3),
      distributionRow(ethereum, 0.25),
      distributionRow(cardano, 0.2),
      distributionRow(polkadot, 0.15),
      distributionRow(litecoin, 0.05),
      distributionRow(dogecoin, 0.05),
    ]);

    const { result } = renderViewModel();

    expect(result.current.segments.map(({ label }) => label)).toEqual([
      "BTC",
      "ETH",
      "ADA",
      "DOT",
      "LTC",
      "DOGE",
    ]);
  });

  it("groups the assets below 0.1% into one other segment", () => {
    mockDistribution([
      distributionRow(bitcoin, 0.7),
      distributionRow(ethereum, 0.2993),
      distributionRow(cardano, 0.0004),
      distributionRow(litecoin, 0.0003),
    ]);

    const { result } = renderViewModel();

    const { segments } = result.current;
    expect(segments.map(({ label }) => label)).toEqual(["BTC", "ETH", "Other"]);
    expect(segments[2].value).toBeCloseTo(0.0007, 6);
  });

  it("groups several assets without any share into the other segment", () => {
    mockDistribution([
      distributionRow(bitcoin, 1),
      distributionRow(ethereum, 0),
      distributionRow(cardano, 0),
    ]);

    const { result } = renderViewModel();

    expect(result.current.segments.map(({ label }) => label)).toEqual(["BTC", "Other"]);
  });

  it("keeps a lone small asset on its own", () => {
    mockDistribution([distributionRow(bitcoin, 0.9996), distributionRow(ethereum, 0.0004)]);

    const { result } = renderViewModel();

    expect(result.current.segments.map(({ label }) => label)).toEqual(["BTC", "ETH"]);
  });

  it("counts every asset, including the grouped ones, at the center", () => {
    mockDistribution([
      distributionRow(bitcoin, 0.7),
      distributionRow(ethereum, 0.2993),
      distributionRow(cardano, 0.0004),
      distributionRow(litecoin, 0.0003),
    ]);

    const { result } = renderViewModel();

    expect(result.current.assetsCount).toBe(4);
  });

  it("lists an asset without any share after the others, with no weight in the donut", () => {
    mockDistribution([distributionRow(ethereum, 0), distributionRow(bitcoin, 1)]);

    const { result } = renderViewModel();

    const { segments } = result.current;
    expect(result.current.assetsCount).toBe(2);
    expect(segments.map(({ label }) => label)).toEqual(["BTC", "ETH"]);
    expect(segments[1].value).toBe(0);
  });

  it("leaves blacklisted tokens out", () => {
    mockDistribution([
      distributionRow(bitcoin, 0.5),
      distributionRow(ethereum, 0.25),
      distributionRow(usdcToken, 0.25),
    ]);

    const { result } = renderViewModel(jest.fn(), state => ({
      ...state,
      settingsAssetManagement: {
        ...state.settingsAssetManagement,
        blacklistedTokenIds: [usdcToken.id],
      },
    }));

    expect(result.current.segments.map(({ id }) => id)).toEqual([bitcoin.id, ethereum.id]);
    expect(result.current.assetsCount).toBe(2);
  });
});
