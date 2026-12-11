import { track } from "@shared/analytics";
import { act, renderHook } from "tests/testSetup";
import { BITCOIN_ASSET } from "@ledgerhq/asset-aggregation/mocks/categorizedAssets.mock";
import type { AssetTableItem } from "@features/platform-assets-table";
import { usePortfolioStocksViewModel } from "../usePortfolioStocksViewModel";

const mockNavigate = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  setTrackingSource: jest.fn(),
}));

jest.mock("LLD/hooks/useCategorizedAssets", () => ({
  useCategorizedAssetsFromPortfolio: () => ({
    categorizedAssets: { cryptos: [], stablecoins: [], stocks: [BITCOIN_ASSET] },
    isLoadingStocks: false,
    isStocksError: false,
  }),
}));

jest.mock("@features/platform-aggregated-assets", () => ({
  ...jest.requireActual("@features/platform-aggregated-assets"),
  useMarketDayChangeByCurrencyId: () => ({}),
}));

const stockItem: AssetTableItem = { ...BITCOIN_ASSET, isPlaceholder: false };

describe("usePortfolioStocksViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("tracks asset_clicked with the asset section flow and stocks category when a stock row is clicked", () => {
    const { result } = renderHook(() => usePortfolioStocksViewModel());

    act(() => {
      result.current.section.onItemClick(stockItem);
    });

    expect(track).toHaveBeenCalledWith("asset_clicked", {
      asset: stockItem.currency.name,
      page: "Portfolio",
      flow: "asset section",
      category: "stocks",
    });
    expect(mockNavigate).toHaveBeenCalledWith(`/asset/${stockItem.currency.id}`);
  });
});
