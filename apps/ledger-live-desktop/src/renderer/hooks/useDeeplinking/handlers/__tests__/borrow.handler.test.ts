import { borrowHandler } from "../borrow.handler";
import { createMockContext } from "./test-utils";

const WBTC = "ethereum/erc20/wrapped_bitcoin";

const depositLink = {
  type: "borrow" as const,
  path: "",
  query: { intent: "deposit", collateralCurrencyId: WBTC },
  search: `?intent=deposit&collateralCurrencyId=${WBTC}`,
};

describe("borrow.handler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("borrowHandler", () => {
    it("opens borrow without openId for a link without query", () => {
      const context = createMockContext();

      borrowHandler({ type: "borrow", path: "", query: {}, search: "" }, context);

      expect(context.navigate).toHaveBeenCalledWith(
        "/borrow",
        { source: "deeplink", returnTo: "/", openId: undefined },
        "",
      );
    });

    it("passes search params to borrow", () => {
      const context = createMockContext();

      borrowHandler(
        { type: "borrow", path: "", query: { action: "open" }, search: "?action=open" },
        context,
      );

      expect(context.navigate).toHaveBeenCalledWith(
        "/borrow",
        { source: "deeplink", returnTo: "/", openId: undefined },
        "?action=open",
      );
    });

    it("leaves returnTo and openId to the open session for a plain link", () => {
      const context = createMockContext({ currentPathname: "/borrow" });

      borrowHandler({ type: "borrow", path: "", query: {}, search: "" }, context);

      expect(context.navigate).toHaveBeenCalledWith(
        "/borrow",
        { source: "deeplink", returnTo: undefined, openId: undefined },
        "",
      );
    });

    it("forwards the deposit params with an openId and returns to the current page", () => {
      const context = createMockContext({ currentPathname: "/asset/bitcoin" });

      borrowHandler(depositLink, context);

      expect(context.navigate).toHaveBeenCalledWith(
        "/borrow",
        {
          source: "deeplink",
          intent: "deposit",
          collateralCurrencyId: WBTC,
          returnTo: "/asset/bitcoin",
          openId: expect.any(String),
        },
        depositLink.search,
      );
    });

    it("leaves returnTo to the open session for a deposit link", () => {
      const context = createMockContext({ currentPathname: "/borrow" });

      borrowHandler(depositLink, context);

      expect(context.navigate).toHaveBeenCalledWith(
        "/borrow",
        expect.objectContaining({ returnTo: undefined, openId: expect.any(String) }),
        depositLink.search,
      );
    });

    it("gives each opening of the same deposit link its own openId", () => {
      const context = createMockContext();

      borrowHandler(depositLink, context);
      borrowHandler(depositLink, context);

      const [first, second] = jest
        .mocked(context.navigate)
        .mock.calls.map(([, state]) => state?.openId);
      expect(first).toEqual(expect.any(String));
      expect(second).not.toBe(first);
    });

    it("never forwards params outside the deposit whitelist", () => {
      const context = createMockContext();

      borrowHandler(
        {
          type: "borrow",
          path: "",
          query: { intent: "deposit", goToURL: "https://evil.example", source: "asset_page" },
          search: "",
        },
        context,
      );

      expect(context.navigate).toHaveBeenCalledWith(
        "/borrow",
        { source: "deeplink", intent: "deposit", returnTo: "/", openId: expect.any(String) },
        "",
      );
    });
  });
});
