import { track } from "@shared/analytics";
import { act, renderHook } from "@tests/test-renderer";
import { MOCK_MARKET_PERFORMERS } from "@ledgerhq/live-common/market/utils/fixtures";
import useMarketBannerViewModel from "../useMarketBannerViewModel";

const mockedTrack = jest.mocked(track);

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const mockOpenFromMarket = jest.fn();
jest.mock("LLM/features/AssetDetail/hooks/useAssetDetailNavigation", () => ({
  useAssetDetailNavigation: () => ({ openFromMarket: mockOpenFromMarket }),
}));

const [bitcoin] = MOCK_MARKET_PERFORMERS;

describe("useMarketBannerViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("onTilePress", () => {
    it("tracks asset_clicked with the portfolio flow", () => {
      const { result } = renderHook(() => useMarketBannerViewModel());

      act(() => result.current.onTilePress(bitcoin));

      expect(mockedTrack).toHaveBeenCalledWith("asset_clicked", {
        asset: bitcoin.name,
        page: "Wallet",
        flow: "portfolio",
      });
    });

    it("no longer tracks the Market Tile button_clicked event", () => {
      const { result } = renderHook(() => useMarketBannerViewModel());

      act(() => result.current.onTilePress(bitcoin));

      expect(mockedTrack).not.toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({ button: "Market Tile" }),
      );
    });

    it("opens the asset detail from the market banner", () => {
      const { result } = renderHook(() => useMarketBannerViewModel());

      act(() => result.current.onTilePress(bitcoin));

      expect(mockOpenFromMarket).toHaveBeenCalledWith({
        marketCurrencyId: bitcoin.id,
        ledgerCurrencyIds: bitcoin.ledgerIds,
        source: "market_banner",
      });
    });
  });
});
