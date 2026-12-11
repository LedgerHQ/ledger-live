import React from "react";
import { render, screen } from "tests/testSetup";
import { TrendingAssetsList } from "../components/TrendingAssetsList";
import { useNavigate } from "react-router";
import { MOCK_MARKET_PERFORMERS } from "@ledgerhq/live-common/market/utils/fixtures";
import { useHorizontalScroll } from "LLD/components/HorizontalScroll/hooks/useHorizontalScroll";
import { setTrackingSource, track } from "@shared/analytics";
import { MARKET_BANNER_TRACKING_SOURCE } from "../utils/constants";

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: jest.fn(),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
  setTrackingSource: jest.fn(),
}));

jest.mock("LLD/components/HorizontalScroll/hooks/useHorizontalScroll");

const mockGetCategory = jest.fn();
jest.mock("@features/platform-aggregated-assets", () => ({
  ...jest.requireActual("@features/platform-aggregated-assets"),
  useAssetTrackingCategory: () => mockGetCategory,
}));

const mockSetTrackingSource = jest.mocked(setTrackingSource);

const mockNavigate = jest.fn();
(useNavigate as jest.Mock).mockReturnValue(mockNavigate);

const mockScrollLeft = jest.fn();
const mockScrollRight = jest.fn();
const mockUseHorizontalScroll = useHorizontalScroll as jest.Mock;

const defaultScrollState = {
  scrollContainerRef: { current: null },
  isAtStart: true,
  isAtEnd: false,
  scrollLeft: mockScrollLeft,
  scrollRight: mockScrollRight,
};

describe("TrendingAssetsList", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetCategory.mockReturnValue("crypto");
    mockUseHorizontalScroll.mockReturnValue(defaultScrollState);
  });

  it("should render assets, hide left arrow, show right arrow and handle scroll right at start position", async () => {
    const { user } = render(
      <TrendingAssetsList items={MOCK_MARKET_PERFORMERS} isLoading={false} isError={false} />,
    );

    expect(screen.getByTestId("trending-assets-list")).toBeVisible();
    expect(screen.getByText("BTC")).toBeVisible();
    expect(screen.getByText("ETH")).toBeVisible();
    expect(screen.queryByTestId("scroll-arrow-left")).not.toBeInTheDocument();
    expect(screen.getByTestId("scroll-arrow-right")).toBeVisible();

    await user.click(screen.getByLabelText("Scroll right"));
    expect(mockScrollRight).toHaveBeenCalledTimes(1);
  });

  it("should navigate to asset detail page when asset is clicked", async () => {
    const { user } = render(
      <TrendingAssetsList items={MOCK_MARKET_PERFORMERS} isLoading={false} isError={false} />,
    );

    await user.click(screen.getByTestId("market-banner-asset-bitcoin"));
    expect(mockSetTrackingSource).toHaveBeenCalledWith(MARKET_BANNER_TRACKING_SOURCE);
    expect(mockNavigate).toHaveBeenCalledWith("/asset/bitcoin", {
      state: { id: "bitcoin", ledgerIds: ["bitcoin"] },
    });
  });

  it("should track asset_clicked with the market banner flow and the asset category when asset is clicked", async () => {
    const { user } = render(
      <TrendingAssetsList items={MOCK_MARKET_PERFORMERS} isLoading={false} isError={false} />,
    );

    mockGetCategory.mockReturnValue("stable");
    await user.click(screen.getByTestId("market-banner-asset-bitcoin"));

    expect(track).toHaveBeenCalledWith("asset_clicked", {
      asset: "Bitcoin",
      page: "Portfolio",
      flow: "market banner",
      category: "stable",
    });
    expect(track).not.toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ button: "Market Tile" }),
    );
  });

  it("should show left arrow and handle scroll left when not at start", async () => {
    mockUseHorizontalScroll.mockReturnValue({
      ...defaultScrollState,
      isAtStart: false,
    });

    const { user } = render(
      <TrendingAssetsList items={MOCK_MARKET_PERFORMERS} isLoading={false} isError={false} />,
    );

    expect(screen.getByTestId("scroll-arrow-left")).toBeVisible();

    await user.click(screen.getByLabelText("Scroll left"));
    expect(mockScrollLeft).toHaveBeenCalledTimes(1);
  });

  it("should hide right arrow when at end of list", () => {
    mockUseHorizontalScroll.mockReturnValue({
      ...defaultScrollState,
      isAtEnd: true,
    });

    render(<TrendingAssetsList items={MOCK_MARKET_PERFORMERS} isLoading={false} isError={false} />);

    expect(screen.queryByTestId("scroll-arrow-right")).not.toBeInTheDocument();
  });
});
