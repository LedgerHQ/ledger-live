import React from "react";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { track } from "@shared/analytics";
import { render, screen } from "@tests/test-renderer";
import { BorrowAssetCtaView } from "../BorrowAssetCtaView";
import { BORROW_ASSET_CTA_TEST_IDS } from "../constants";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const WBTC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/wrapped_bitcoin");
const USDC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin");

const viewModel = {
  target: { role: "collateral", currencyId: WBTC },
  ticker: "WBTC",
  trackingPage: "Asset Detail",
  onPress: jest.fn(),
} as const;

describe("BorrowAssetCtaView", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render nothing when there is no target", () => {
    render(<BorrowAssetCtaView {...viewModel} target={undefined} />);

    expect(screen.queryByTestId(BORROW_ASSET_CTA_TEST_IDS.section)).toBeNull();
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

  it("should call onPress once when Explore is pressed", async () => {
    const { user } = render(<BorrowAssetCtaView {...viewModel} />);

    await user.press(screen.getByTestId(BORROW_ASSET_CTA_TEST_IDS.button));

    expect(viewModel.onPress).toHaveBeenCalledTimes(1);
  });

  it("should expose the Explore button as the only action of the card", () => {
    render(<BorrowAssetCtaView {...viewModel} />);

    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Explore" })).toBeOnTheScreen();
  });

  it("should track one impression with the target", () => {
    render(<BorrowAssetCtaView {...viewModel} />);

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(
      "banner_impression",
      {
        banner: "borrow_asset_cta",
        flow: "borrow",
        page: "Asset Detail",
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
