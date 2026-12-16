import React from "react";
import { act, render, screen } from "tests/testSetup";
import { simulateScrollLayout } from "tests/utils/simulateScrollLayout";
import { TrendingAssetsList } from "../components/TrendingAssetsList";
import { useNavigate } from "react-router";
import { MOCK_MARKET_PERFORMERS } from "@ledgerhq/live-common/market/utils/fixtures";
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

const mockGetCategory = jest.fn();
jest.mock("@features/platform-aggregated-assets", () => ({
  ...jest.requireActual("@features/platform-aggregated-assets"),
  useAssetTrackingCategory: () => mockGetCategory,
}));

const mockSetTrackingSource = jest.mocked(setTrackingSource);

const mockNavigate = jest.fn();
(useNavigate as jest.Mock).mockReturnValue(mockNavigate);

const mockScrollBy = jest.fn();

function renderList() {
  const view = render(
    <TrendingAssetsList items={MOCK_MARKET_PERFORMERS} isLoading={false} isError={false} />,
  );
  const scrollContainer = screen.getByTestId("scroll-container");
  scrollContainer.scrollBy = mockScrollBy;
  return { ...view, scrollContainer };
}

describe("TrendingAssetsList", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetCategory.mockReturnValue("crypto");
  });

  it("should render assets, hide left arrow, show right arrow and handle scroll right at start position", async () => {
    const { user, scrollContainer } = renderList();
    act(() => simulateScrollLayout(scrollContainer, 0, 100, 1000));

    expect(screen.getByTestId("trending-assets-list")).toBeVisible();
    expect(screen.getByText("BTC")).toBeVisible();
    expect(screen.getByText("ETH")).toBeVisible();
    expect(screen.queryByTestId("scroll-arrow-left")).not.toBeInTheDocument();
    expect(screen.getByTestId("scroll-arrow-right")).toBeVisible();

    await user.click(screen.getByLabelText("Scroll right"));
    expect(mockScrollBy).toHaveBeenCalledTimes(1);
    expect(mockScrollBy.mock.calls[0][0].left).toBeGreaterThan(0);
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
    const { user, scrollContainer } = renderList();
    act(() => simulateScrollLayout(scrollContainer, 300, 100, 1000));

    expect(screen.getByTestId("scroll-arrow-left")).toBeVisible();

    await user.click(screen.getByLabelText("Scroll left"));
    expect(mockScrollBy).toHaveBeenCalledTimes(1);
    expect(mockScrollBy.mock.calls[0][0].left).toBeLessThan(0);
  });

  it("should hide right arrow when at end of list", () => {
    const { scrollContainer } = renderList();
    act(() => simulateScrollLayout(scrollContainer, 0, 100, 100));

    expect(screen.queryByTestId("scroll-arrow-right")).not.toBeInTheDocument();
  });
});
