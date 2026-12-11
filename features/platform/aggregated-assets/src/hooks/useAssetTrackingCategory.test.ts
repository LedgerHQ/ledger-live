import { renderHook } from "@testing-library/react";
import { useAssetTrackingCategory } from "./useAssetTrackingCategory";
import { useStablecoinTickers } from "./useStablecoinTickers";
import { useStockAssetIds } from "./useStockAssetIds";

jest.mock("./useStablecoinTickers");
jest.mock("./useStockAssetIds");

const mockTickers = jest.mocked(useStablecoinTickers);
const mockStockIds = jest.mocked(useStockAssetIds);

const usdc = { ticker: "USDC", ledgerIds: ["ethereum/erc20/usdc"] };

function mockLookups(state: { tickersLoading?: boolean; idsError?: boolean }) {
  mockTickers.mockReturnValue({
    tickers: new Set(["USDC"]),
    isLoading: state.tickersLoading ?? false,
    isError: false,
  });
  mockStockIds.mockReturnValue({
    ids: new Set<string>(),
    isLoading: false,
    isError: state.idsError ?? false,
  });
}

describe("useAssetTrackingCategory", () => {
  it("classifies the asset once both lookups are loaded", () => {
    mockLookups({});
    const { result } = renderHook(() => useAssetTrackingCategory("lld", "1.0.0"));

    expect(result.current(usdc)).toBe("stable");
  });

  it("returns undefined while a lookup is loading", () => {
    mockLookups({ tickersLoading: true });
    const { result } = renderHook(() => useAssetTrackingCategory("lld", "1.0.0"));

    expect(result.current(usdc)).toBeUndefined();
  });

  it("returns undefined when a lookup failed", () => {
    mockLookups({ idsError: true });
    const { result } = renderHook(() => useAssetTrackingCategory("lld", "1.0.0"));

    expect(result.current(usdc)).toBeUndefined();
  });
});
