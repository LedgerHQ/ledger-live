import React from "react";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { track } from "@shared/analytics";
import { render, screen, within } from "tests/testSetup";
import { BorrowAssetCtaView } from "../BorrowAssetCtaView";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const WBTC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/wrapped_bitcoin");
const USDC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin");

const viewModel = {
  target: { role: "collateral", currencyId: WBTC },
  ticker: "WBTC",
  trackingPage: "Asset",
  onClick: jest.fn(),
} as const;

describe("BorrowAssetCtaView", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render nothing when there is no target", () => {
    render(<BorrowAssetCtaView {...viewModel} target={undefined} />);

    expect(screen.queryByTestId("asset-detail-borrow-cta")).not.toBeInTheDocument();
    expect(track).not.toHaveBeenCalled();
  });

  it("should render the stablecoins title for a collateral target", () => {
    render(<BorrowAssetCtaView {...viewModel} />);

    expect(screen.getByText("Crypto loans")).toBeVisible();
    expect(screen.getByText("Borrow stablecoins")).toBeVisible();
    expect(screen.getByText("Borrow at competitive rates")).toBeVisible();
  });

  it("should render the ticker title for a loan target", () => {
    render(
      <BorrowAssetCtaView
        {...viewModel}
        target={{ role: "loan", currencyId: USDC }}
        ticker="USDC"
      />,
    );

    expect(screen.getByText("Borrow USDC")).toBeVisible();
  });

  it("should call onClick once when Explore is clicked", async () => {
    const { user } = render(<BorrowAssetCtaView {...viewModel} />);

    await user.click(screen.getByRole("button", { name: "Explore" }));

    expect(viewModel.onClick).toHaveBeenCalledTimes(1);
  });

  it("should expose the Explore button as the only action of the card", () => {
    render(<BorrowAssetCtaView {...viewModel} />);

    expect(
      within(screen.getByTestId("asset-detail-borrow-cta")).getAllByRole("button"),
    ).toHaveLength(1);
  });

  it("should track one impression with the target", () => {
    render(<BorrowAssetCtaView {...viewModel} />);

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(
      "banner_impression",
      {
        banner: "borrow_asset_cta",
        flow: "borrow",
        page: "Asset",
        currency: WBTC,
        role: "collateral",
      },
      { mandatory: undefined },
    );
  });

  it("should track a new impression when the target changes", () => {
    const { rerender } = render(<BorrowAssetCtaView {...viewModel} />);

    rerender(
      <BorrowAssetCtaView
        {...viewModel}
        target={{ role: "loan", currencyId: USDC }}
        ticker="USDC"
      />,
    );

    expect(track).toHaveBeenCalledTimes(2);
    expect(track).toHaveBeenLastCalledWith(
      "banner_impression",
      expect.objectContaining({ currency: USDC, role: "loan" }),
      { mandatory: undefined },
    );
  });
});
