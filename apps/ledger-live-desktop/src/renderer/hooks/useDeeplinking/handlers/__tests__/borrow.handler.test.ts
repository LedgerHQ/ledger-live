import { borrowHandler } from "../borrow.handler";
import { createMockContext } from "./test-utils";

const WBTC = "ethereum/erc20/wrapped_bitcoin";

describe("borrow.handler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("borrowHandler", () => {
    it("navigates to borrow with a deeplink entry when no query", () => {
      const context = createMockContext();

      borrowHandler({ type: "borrow", path: "", query: {}, search: "" }, context);

      expect(context.navigate).toHaveBeenCalledWith(
        "/borrow",
        { source: "deeplink", returnTo: "/", openId: expect.any(String) },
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
        { source: "deeplink", returnTo: "/", openId: expect.any(String) },
        "?action=open",
      );
    });

    it("forwards the deposit params and returns to the current page", () => {
      const context = createMockContext({ currentPathname: "/asset/bitcoin" });

      borrowHandler(
        {
          type: "borrow",
          path: "",
          query: { intent: "deposit", collateralCurrencyId: WBTC },
          search: `?intent=deposit&collateralCurrencyId=${WBTC}`,
        },
        context,
      );

      expect(context.navigate).toHaveBeenCalledWith(
        "/borrow",
        {
          source: "deeplink",
          intent: "deposit",
          collateralCurrencyId: WBTC,
          returnTo: "/asset/bitcoin",
          openId: expect.any(String),
        },
        `?intent=deposit&collateralCurrencyId=${WBTC}`,
      );
    });

    it("keeps the previous returnTo when borrow is already open", () => {
      const context = createMockContext({
        currentPathname: "/borrow",
        currentLocationState: { returnTo: "/accounts" },
      });

      borrowHandler(
        { type: "borrow", path: "", query: { intent: "deposit" }, search: "?intent=deposit" },
        context,
      );

      expect(context.navigate).toHaveBeenCalledWith(
        "/borrow",
        {
          source: "deeplink",
          intent: "deposit",
          returnTo: "/accounts",
          openId: expect.any(String),
        },
        "?intent=deposit",
      );
    });

    it("gives each opening of the same deposit link its own openId", () => {
      const context = createMockContext();
      const link = {
        type: "borrow" as const,
        path: "",
        query: { intent: "deposit", collateralCurrencyId: WBTC },
        search: "",
      };
      const now = jest.spyOn(Date, "now");

      now.mockReturnValueOnce(1000);
      borrowHandler(link, context);
      now.mockReturnValueOnce(2000);
      borrowHandler(link, context);
      now.mockRestore();

      const openIds = jest.mocked(context.navigate).mock.calls.map(([, state]) => state?.openId);
      expect(openIds).toEqual(["1000", "2000"]);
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
