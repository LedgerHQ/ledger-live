import { getStateFromPath } from "@react-navigation/native";
import { NavigatorName, ScreenName } from "~/const";
import { getBorrowDeeplinkPath } from "../getBorrowDeeplinkPath";

const WBTC = "ethereum/erc20/wrapped_bitcoin";

const readQuery = (path: string) => Object.fromEntries(new URLSearchParams(path.split("?")[1]));

describe("getBorrowDeeplinkPath", () => {
  it("opens borrow without openId when the link has no query", () => {
    expect(readQuery(getBorrowDeeplinkPath({}))).toEqual({ source: "deeplink" });
  });

  it("keeps the deposit params of the link with an openId", () => {
    const path = getBorrowDeeplinkPath({ intent: "deposit", collateralCurrencyId: WBTC });

    expect(path.startsWith("borrow?")).toBe(true);
    expect(readQuery(path)).toEqual({
      openId: expect.any(String),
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

    expect(readQuery(path)).toEqual({
      openId: expect.any(String),
      source: "deeplink",
      intent: "deposit",
    });
  });

  it("routes a link with the go-back action and the dashboard intent to plain Borrow params", () => {
    const query = Object.fromEntries(
      new URL("ledgerlive://borrow?action=go-back&intent=dashboard").searchParams,
    );
    const borrowLinking: Parameters<typeof getStateFromPath>[1] = {
      screens: { [NavigatorName.Borrow]: { screens: { [ScreenName.Borrow]: "borrow" } } },
    };

    const state = getStateFromPath(getBorrowDeeplinkPath(query), borrowLinking);

    expect(state?.routes[0]?.state?.routes[0]).toEqual(
      expect.objectContaining({ name: ScreenName.Borrow, params: { source: "deeplink" } }),
    );
  });

  it("gives each opening of the same deposit link its own openId", () => {
    const query = { intent: "deposit", collateralCurrencyId: WBTC };
    const [first, second] = [getBorrowDeeplinkPath(query), getBorrowDeeplinkPath(query)].map(
      path => readQuery(path).openId,
    );

    expect(second).not.toBe(first);
  });
});
