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
        { source: "deeplink", returnTo: "/" },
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
        { source: "deeplink", returnTo: "/" },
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
        { source: "deeplink", intent: "deposit", returnTo: "/accounts" },
        "?intent=deposit",
      );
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
        { source: "deeplink", intent: "deposit", returnTo: "/" },
        "",
      );
    });
  });
});
