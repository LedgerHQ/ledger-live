import { nextBorrowAppSession, type BorrowAppSession } from "../borrowAppSession";

const WBTC = "ethereum/erc20/wrapped_bitcoin";

const depositState = { source: "deeplink", intent: "deposit", collateralCurrencyId: WBTC };

describe("nextBorrowAppSession", () => {
  it("returns to the page that opened Borrow", () => {
    expect(nextBorrowAppSession(undefined, { returnTo: "/portfolio" })).toEqual({
      openId: undefined,
      entry: undefined,
      returnTo: "/portfolio",
    });
  });

  it.each([null, {}, { returnTo: "" }])("returns to the portfolio when the state is %p", state => {
    expect(nextBorrowAppSession(undefined, state).returnTo).toBe("/");
  });

  it("keeps the same session when the state carries no new openId", () => {
    const current = nextBorrowAppSession(undefined, {
      ...depositState,
      openId: "1",
      returnTo: "/asset/bitcoin",
    });

    expect(nextBorrowAppSession(current, { source: "deeplink", returnTo: "/settings" })).toBe(
      current,
    );
  });

  it("keeps the returnTo of the previous session for a new openId without returnTo", () => {
    const current: BorrowAppSession = {
      openId: "1",
      entry: { source: "deeplink" },
      returnTo: "/asset/bitcoin",
    };

    expect(nextBorrowAppSession(current, { ...depositState, openId: "2" })).toEqual({
      openId: "2",
      entry: depositState,
      returnTo: "/asset/bitcoin",
    });
  });
});
