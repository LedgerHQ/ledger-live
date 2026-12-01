import { getBorrowDeeplinkPath } from "../getBorrowDeeplinkPath";

const WBTC = "ethereum/erc20/wrapped_bitcoin";

const readQuery = (path: string) => Object.fromEntries(new URLSearchParams(path.split("?")[1]));

describe("getBorrowDeeplinkPath", () => {
  it("opens borrow with the deeplink source when the link has no query", () => {
    expect(readQuery(getBorrowDeeplinkPath({}))).toEqual({ source: "deeplink" });
  });

  it("keeps the deposit params of the link", () => {
    const path = getBorrowDeeplinkPath({ intent: "deposit", collateralCurrencyId: WBTC });

    expect(path.startsWith("borrow?")).toBe(true);
    expect(readQuery(path)).toEqual({
      source: "deeplink",
      intent: "deposit",
      collateralCurrencyId: WBTC,
    });
  });

  it("drops params outside the deposit whitelist and a forged source", () => {
    const path = getBorrowDeeplinkPath({
      intent: "deposit",
      source: "asset_page",
      action: "go-back",
      goToURL: "https://evil.example",
    });

    expect(readQuery(path)).toEqual({ source: "deeplink", intent: "deposit" });
  });
});
