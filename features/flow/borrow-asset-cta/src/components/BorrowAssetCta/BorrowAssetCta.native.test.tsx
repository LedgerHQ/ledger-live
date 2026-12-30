import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import { track } from "@shared/analytics";
import { BorrowAssetCta } from "./BorrowAssetCta";
import { createTestWrapper } from "../../testing/createTestWrapper";
import { USDC, WBTC, borrowFlags } from "../../testing/fixtures";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

const mockTrack = jest.mocked(track);
const COLLATERAL_TICKERS = new Map([[WBTC, "WBTC"]]);

function renderCta(fundedCurrencyTickers: ReadonlyMap<CryptoOrTokenCurrencyId, string>) {
  const onOpenBorrow = jest.fn();
  function renderElement(tickers: ReadonlyMap<CryptoOrTokenCurrencyId, string>) {
    return (
      <BorrowAssetCta
        fundedCurrencyTickers={tickers}
        page="Asset Detail"
        onOpenBorrow={onOpenBorrow}
      />
    );
  }
  const { rerender } = render(renderElement(fundedCurrencyTickers), {
    wrapper: createTestWrapper(borrowFlags()),
  });
  return {
    onOpenBorrow,
    user: userEvent.setup(),
    rerenderWith: (tickers: ReadonlyMap<CryptoOrTokenCurrencyId, string>) =>
      rerender(renderElement(tickers)),
  };
}

describe("BorrowAssetCta (Native)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render nothing when there is no target", () => {
    renderCta(new Map());

    expect(screen.queryByTestId("asset-detail-borrow-cta")).toBeNull();
    expect(mockTrack).not.toHaveBeenCalled();
  });

  it("should render the stablecoins copy when a collateral is funded", () => {
    renderCta(COLLATERAL_TICKERS);

    expect(screen.getByText("Crypto loans")).toBeVisible();
    expect(screen.getByText("Borrow stablecoins")).toBeVisible();
    expect(screen.getByText("Borrow at competitive rates")).toBeVisible();
  });

  it("should render the ticker title when a loan currency is funded", () => {
    renderCta(new Map([[USDC, "USDC"]]));

    expect(screen.getByTestId("asset-detail-borrow-cta-title")).toHaveTextContent("Borrow USDC");
  });

  it("should open Borrow once when the card is pressed", async () => {
    const { onOpenBorrow, user } = renderCta(COLLATERAL_TICKERS);

    await user.press(screen.getByText("Borrow stablecoins"));

    expect(onOpenBorrow).toHaveBeenCalledTimes(1);
  });

  it("should keep the action button out of the accessibility tree and touch handling", () => {
    renderCta(COLLATERAL_TICKERS);

    const button = screen.getByTestId("asset-detail-borrow-cta-button");
    expect(button).toHaveProp("accessible", false);
    expect(button).toHaveProp("pointerEvents", "none");
  });

  it("should track one impression with the target", () => {
    renderCta(COLLATERAL_TICKERS);

    expect(mockTrack).toHaveBeenCalledTimes(1);
    expect(mockTrack).toHaveBeenCalledWith(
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
    const { rerenderWith } = renderCta(COLLATERAL_TICKERS);

    rerenderWith(new Map([[USDC, "USDC"]]));

    expect(mockTrack).toHaveBeenCalledTimes(2);
    expect(mockTrack).toHaveBeenLastCalledWith(
      "banner_impression",
      expect.objectContaining({ currency: USDC, role: "loan" }),
      { mandatory: undefined },
    );
  });
});
