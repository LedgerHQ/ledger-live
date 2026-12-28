import { renderHook } from "@testing-library/react-native";
import { useAssetMarketData } from "../../../hooks/useAssetMarketData";
import { useAssetInfoSectionsViewModel } from "../useAssetInfoSectionsViewModel";

jest.mock("../../../hooks/useAssetMarketData");

const mockUseAssetMarketData = jest.mocked(useAssetMarketData);

function mockMarketData(data: { marketId?: string; ledgerIds: string[] }) {
  mockUseAssetMarketData.mockReturnValue(data as unknown as ReturnType<typeof useAssetMarketData>);
}

describe("useAssetInfoSectionsViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns the market id and the first ledger id", () => {
    mockMarketData({ marketId: "bitcoin", ledgerIds: ["bitcoin", "bitcoin-testnet"] });

    const { result } = renderHook(() => useAssetInfoSectionsViewModel({ marketApiId: "bitcoin" }));

    expect(result.current).toEqual({ marketId: "bitcoin", ledgerId: "bitcoin" });
  });

  it("returns no ledger id when the asset has none", () => {
    mockMarketData({ marketId: undefined, ledgerIds: [] });

    const { result } = renderHook(() => useAssetInfoSectionsViewModel({}));

    expect(result.current).toEqual({ marketId: undefined, ledgerId: undefined });
  });

  it("passes the known ids to the market data lookup", () => {
    mockMarketData({ marketId: "solana", ledgerIds: ["solana"] });

    renderHook(() =>
      useAssetInfoSectionsViewModel({
        marketApiId: "solana",
        knownLedgerIds: ["solana"],
        knownMarketId: "solana",
      }),
    );

    expect(mockUseAssetMarketData).toHaveBeenCalledWith({
      marketApiId: "solana",
      knownLedgerIds: ["solana"],
      knownMarketId: "solana",
    });
  });
});
