import { track } from "@shared/analytics";
import { act, renderHook } from "tests/testSetup";
import { useStocksSectionViewModel } from "../useStocksSectionViewModel";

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

describe("useStocksSectionViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("navigates to asset detail with market state when a stock is selected", () => {
    const { result } = renderHook(() => useStocksSectionViewModel());

    act(() => {
      result.current.navigateToAsset(
        "spacex-xstock",
        { id: "spacex-xstock", ledgerIds: ["solana/spl/spacex"] },
        "SpaceX xStock",
      );
    });

    expect(mockNavigate).toHaveBeenCalledWith("/asset/spacex-xstock", {
      state: { id: "spacex-xstock", ledgerIds: ["solana/spl/spacex"] },
    });
  });

  it("tracks asset_clicked with the asset section flow and stocks category when a stock is selected", () => {
    const { result } = renderHook(() => useStocksSectionViewModel());

    act(() => {
      result.current.navigateToAsset(
        "spacex-xstock",
        { id: "spacex-xstock", ledgerIds: ["solana/spl/spacex"] },
        "SpaceX xStock",
      );
    });

    expect(track).toHaveBeenCalledWith("asset_clicked", {
      asset: "SpaceX xStock",
      page: "Portfolio",
      flow: "asset section",
      category: "stocks",
    });
  });

  it("tracks button_clicked with explore_all when Explore all is clicked", () => {
    const { result } = renderHook(() => useStocksSectionViewModel());

    act(() => {
      result.current.onSeeAll();
    });

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "explore_all",
      type: "stocks",
      page: "Portfolio",
    });
  });
});
