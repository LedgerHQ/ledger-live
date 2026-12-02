import { getBorrowDeeplinkPath } from "../getBorrowDeeplinkPath";

const WBTC = "ethereum/erc20/wrapped_bitcoin";

const readQuery = (path: string) => Object.fromEntries(new URLSearchParams(path.split("?")[1]));

describe("getBorrowDeeplinkPath", () => {
  it("opens borrow with the deeplink source when the link has no query", () => {
    expect(readQuery(getBorrowDeeplinkPath({}, "1"))).toEqual({ openId: "1", source: "deeplink" });
  });

  it("keeps the deposit params of the link", () => {
    const path = getBorrowDeeplinkPath({ intent: "deposit", collateralCurrencyId: WBTC }, "1");

    expect(path.startsWith("borrow?")).toBe(true);
    expect(readQuery(path)).toEqual({
      openId: "1",
      source: "deeplink",
      intent: "deposit",
      collateralCurrencyId: WBTC,
    });
  });

  it("drops params outside the deposit whitelist and a forged source", () => {
    const path = getBorrowDeeplinkPath(
      {
        intent: "deposit",
        source: "asset_page",
        action: "go-back",
        goToURL: "https://evil.example",
      },
      "1",
    );

    expect(readQuery(path)).toEqual({ openId: "1", source: "deeplink", intent: "deposit" });
  });

  it("gives each opening of the same link its own openId", () => {
    const now = jest.spyOn(Date, "now");
    now.mockReturnValueOnce(1000).mockReturnValueOnce(2000);

    const openIds = [getBorrowDeeplinkPath({}), getBorrowDeeplinkPath({})].map(
      path => readQuery(path).openId,
    );
    now.mockRestore();

    expect(openIds).toEqual(["1000", "2000"]);
  });
});
