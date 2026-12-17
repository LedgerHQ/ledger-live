import { useAssetMarketData } from "../useAssetMarketData";

const mockUseGetCurrencyDataQuery = jest.fn();
const mockUseGetAssetDataQuery = jest.fn();

jest.mock("react", () => ({
  ...jest.requireActual("react"),
  useMemo: <T>(factory: () => T) => factory(),
}));

jest.mock("@ledgerhq/live-common/market/state-manager/api", () => ({
  useGetCurrencyDataQuery: (...args: unknown[]) => mockUseGetCurrencyDataQuery(...args),
}));

jest.mock("@domain/api-aggregated-assets", () => ({
  assetsDataApi: {
    useGetAssetDataQuery: (...args: unknown[]) => mockUseGetAssetDataQuery(...args),
  },
}));

jest.mock("@features/platform-aggregated-assets", () => ({
  selectCurrency: (assetData: unknown) => ({ stale: assetData }),
  useAssetsData: () => ({ data: undefined }),
}));

jest.mock("@features/platform-market-countervalues", () => ({
  useUsdToFiatRate: () => ({ status: "ready", rate: 1 }),
}));

const input = {
  marketApiId: "bitcoin",
  counterCurrency: "usd",
  product: "lld",
  version: "1.0.0",
} as const;

describe("useAssetMarketData", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseGetAssetDataQuery.mockReturnValue({ isLoading: false, isError: false });
  });

  it("does not leak the previous asset's market data while the new asset is loading", () => {
    mockUseGetCurrencyDataQuery.mockReturnValue({
      data: { id: "ethereum", ledgerIds: ["ethereum"] },
      currentData: undefined,
      isLoading: false,
      isError: false,
    });

    const result = useAssetMarketData(input);

    expect(result.marketId).toBeUndefined();
    expect(result.ledgerIds).toEqual([]);
  });

  it("does not leak the previous asset's DADA data while the new asset is loading", () => {
    mockUseGetCurrencyDataQuery.mockReturnValue({ isLoading: false, isError: false });
    mockUseGetAssetDataQuery.mockReturnValue({
      data: { markets: { ethereum: { id: "ethereum" } } },
      currentData: undefined,
      isLoading: false,
      isError: false,
    });

    const result = useAssetMarketData({ ...input, knownLedgerIds: ["bitcoin"] });

    expect(result.ledgerCurrencyFromDada).toBeUndefined();
  });

  it("returns the market id and ledger ids of the current asset once loaded", () => {
    mockUseGetCurrencyDataQuery.mockReturnValue({
      currentData: { id: "bitcoin", ledgerIds: ["bitcoin"] },
      isLoading: false,
      isError: false,
    });

    const result = useAssetMarketData(input);

    expect(result.marketId).toBe("bitcoin");
    expect(result.ledgerIds).toEqual(["bitcoin"]);
  });

  it("reports loading while an uncached asset is fetched after a previous one loaded", () => {
    mockUseGetCurrencyDataQuery.mockReturnValue({
      currentData: undefined,
      isLoading: false,
      isFetching: true,
      isError: false,
    });

    expect(useAssetMarketData(input).isLoading).toBe(true);
  });

  it("does not report loading on a background refetch of loaded data", () => {
    mockUseGetCurrencyDataQuery.mockReturnValue({
      currentData: { id: "bitcoin", ledgerIds: ["bitcoin"] },
      isLoading: false,
      isFetching: true,
      isError: false,
    });

    expect(useAssetMarketData(input).isLoading).toBe(false);
  });

  it("reports loading while the per-asset DADA query fetches an uncached arg", () => {
    mockUseGetCurrencyDataQuery.mockReturnValue({ isLoading: false, isError: false });
    mockUseGetAssetDataQuery.mockReturnValue({
      currentData: undefined,
      isLoading: false,
      isFetching: true,
      isError: false,
    });

    expect(useAssetMarketData({ ...input, knownLedgerIds: ["bitcoin"] }).isLoading).toBe(true);
  });
});
