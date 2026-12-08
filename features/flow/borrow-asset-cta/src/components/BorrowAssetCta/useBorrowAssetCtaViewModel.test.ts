import { act, renderHook } from "@testing-library/react";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import { track } from "@shared/analytics";
import { createTestWrapper } from "../../testing/createTestWrapper";
import { ARB_USDT, ETH_USDT, WBTC, borrowFlags } from "../../testing/fixtures";
import { useBorrowAssetCtaViewModel } from "./useBorrowAssetCtaViewModel";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

const mockTrack = jest.mocked(track);

function renderViewModel(
  fundedCurrencyTickers: ReadonlyMap<CryptoOrTokenCurrencyId, string>,
  flags = borrowFlags(),
) {
  const onOpenBorrow = jest.fn();
  const hook = renderHook(
    ({ tickers }) =>
      useBorrowAssetCtaViewModel({ fundedCurrencyTickers: tickers, page: "Asset", onOpenBorrow }),
    { initialProps: { tickers: fundedCurrencyTickers }, wrapper: createTestWrapper(flags) },
  );
  return { ...hook, onOpenBorrow };
}

describe("useBorrowAssetCtaViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should target the loan role when a borrowable stablecoin is funded", () => {
    const { result } = renderViewModel(new Map([[ETH_USDT, "USDT"]]));

    expect(result.current?.impression).toMatchObject({ currency: ETH_USDT, role: "loan" });
    expect(result.current?.view.cardTitle).toBe("Borrow USDT");
  });

  it("should target the collateral role with the stablecoins copy when a collateral is funded", () => {
    const { result } = renderViewModel(new Map([[WBTC, "WBTC"]]));

    expect(result.current?.impressionKey).toBe(`collateral:${WBTC}`);
    expect(result.current?.view).toMatchObject({
      sectionTitle: "Crypto loans",
      cardTitle: "Borrow stablecoins",
      description: "Borrow at competitive rates",
      actionLabel: "Explore",
    });
  });

  it("should have no target when the Borrow live app is disabled", () => {
    const { result } = renderViewModel(
      new Map([[ETH_USDT, "USDT"]]),
      borrowFlags({ liveApp: false }),
    );

    expect(result.current).toBeUndefined();
  });

  it("should have no target when borrowMarkets is disabled", () => {
    const { result } = renderViewModel(
      new Map([[ETH_USDT, "USDT"]]),
      borrowFlags({ markets: false }),
    );

    expect(result.current).toBeUndefined();
  });

  it("should have no target when no currency is funded", () => {
    const { result } = renderViewModel(new Map());

    expect(result.current).toBeUndefined();
  });

  it("should have no target when only another network of the asset is funded", () => {
    const { result } = renderViewModel(new Map([[ARB_USDT, "USDT"]]));

    expect(result.current).toBeUndefined();
  });

  it("should take the ticker of the targeted currency from the funded tickers", () => {
    const { result } = renderViewModel(new Map([[ETH_USDT, "USDTE"]]));

    expect(result.current?.view.cardTitle).toBe("Borrow USDTE");
  });

  it("should track the click before opening Borrow with the asset page entry", () => {
    const { result, onOpenBorrow } = renderViewModel(new Map([[ETH_USDT, "USDT"]]));

    act(() => result.current?.view.onOpen());

    expect(mockTrack).toHaveBeenCalledWith("button_clicked", {
      button: "borrow_asset_cta",
      flow: "borrow",
      page: "Asset",
      currency: ETH_USDT,
      role: "loan",
    });
    expect(onOpenBorrow).toHaveBeenCalledTimes(1);
    expect(onOpenBorrow).toHaveBeenCalledWith({
      source: "asset_page",
      intent: "deposit",
      loanCurrencyId: ETH_USDT,
    });
    expect(mockTrack.mock.invocationCallOrder[0]).toBeLessThan(
      onOpenBorrow.mock.invocationCallOrder[0],
    );
  });

  it("should open Borrow with the collateral entry when a collateral is funded", () => {
    const { result, onOpenBorrow } = renderViewModel(new Map([[WBTC, "WBTC"]]));

    act(() => result.current?.view.onOpen());

    expect(onOpenBorrow).toHaveBeenCalledWith({
      source: "asset_page",
      intent: "deposit",
      collateralCurrencyId: WBTC,
    });
  });

  it("should keep the same open callback when rerendered with the same funded tickers", () => {
    const tickers = new Map([[ETH_USDT, "USDT"]]);
    const { result, rerender } = renderViewModel(tickers);
    const firstOnOpen = result.current?.view.onOpen;

    rerender({ tickers });

    expect(result.current?.view.onOpen).toBe(firstOnOpen);
  });
});
