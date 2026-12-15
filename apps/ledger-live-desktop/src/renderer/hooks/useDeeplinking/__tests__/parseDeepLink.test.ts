import { parseDeepLink, createRoute } from "../parseDeepLink";

describe("parseDeepLink", () => {
  describe("parseDeepLink function", () => {
    it("parses basic deeplink URL", () => {
      const result = parseDeepLink("ledgerwallet://accounts");

      expect(result.url).toBe("accounts");
      expect(result.path).toBe("");
      expect(result.query).toEqual({});
      expect(result.search).toBe("");
    });

    it("parses deeplink with path", () => {
      const result = parseDeepLink("ledgerwallet://settings/about");

      expect(result.url).toBe("settings");
      expect(result.path).toBe("about");
    });

    it("parses deeplink with query parameters", () => {
      const result = parseDeepLink("ledgerwallet://send?currency=btc&amount=1.5");

      expect(result.url).toBe("send");
      expect(result.query).toEqual({
        currency: "btc",
        amount: "1.5",
      });
    });

    it("parses deeplink with both path and query", () => {
      const result = parseDeepLink("ledgerwallet://earn/deposit?cryptoAssetId=eth&accountId=123");

      expect(result.url).toBe("earn");
      expect(result.path).toBe("deposit");
      expect(result.query).toEqual({
        cryptoAssetId: "eth",
        accountId: "123",
      });
    });

    it("preserves search string", () => {
      const result = parseDeepLink("ledgerwallet://buy?currency=btc&ref=campaign");

      expect(result.search).toBe("?currency=btc&ref=campaign");
    });

    it("extracts tracking data", () => {
      const result = parseDeepLink(
        "ledgerwallet://send?ajs_prop_source=email&ajs_prop_campaign=promo&currency=eth",
      );

      expect(result.tracking).toEqual({
        ajsPropSource: "email",
        ajsPropCampaign: "promo",
        ajsPropTrackData: undefined,
        currency: "eth",
        installApp: undefined,
        appName: undefined,
        deeplinkSource: undefined,
        deeplinkType: undefined,
        deeplinkDestination: undefined,
        deeplinkChannel: undefined,
        deeplinkMedium: undefined,
        deeplinkCampaign: undefined,
        deeplinkLocation: undefined,
        url: "send",
      });
    });

    it("strips leading and trailing slashes from path", () => {
      const result = parseDeepLink("ledgerwallet://discover//paraswap/");

      expect(result.path).toBe("paraswap");
    });
  });

  describe("createRoute function", () => {
    it("creates accounts route", () => {
      const parsed = parseDeepLink("ledgerwallet://accounts?address=bc1q123");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "accounts",
        address: "bc1q123",
      });
    });

    it("creates account route", () => {
      const parsed = parseDeepLink("ledgerwallet://account?currency=btc&address=bc1q456");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "account",
        currency: "btc",
        address: "bc1q456",
      });
    });

    it("creates add-account route", () => {
      const parsed = parseDeepLink("ledgerwallet://add-account?currency=ethereum");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "add-account",
        currency: "ethereum",
      });
    });

    it("creates buy route", () => {
      const parsed = parseDeepLink("ledgerwallet://buy?currency=btc");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "buy",
        search: "?currency=btc",
      });
    });

    it("creates earn route", () => {
      const parsed = parseDeepLink("ledgerwallet://earn/deposit?cryptoAssetId=eth");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "earn",
        path: "deposit",
        cryptoAssetId: "eth",
        accountId: undefined,
        search: "?cryptoAssetId=eth",
      });
    });

    it("creates earn simulate route", () => {
      const parsed = parseDeepLink("ledgerwallet://earn/simulate");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "earn",
        path: "simulate",
        cryptoAssetId: undefined,
        accountId: undefined,
        search: "",
      });
    });

    it("creates borrow route", () => {
      const parsed = parseDeepLink("ledgerwallet://borrow?action=open");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "borrow",
        path: "",
        query: { action: "open" },
        search: "?action=open",
      });
    });

    it("creates borrow route with deposit params", () => {
      const parsed = parseDeepLink(
        "ledgerwallet://borrow?intent=deposit&loanCurrencyId=ethereum/erc20/usd__coin",
      );
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "borrow",
        path: "",
        query: { intent: "deposit", loanCurrencyId: "ethereum/erc20/usd__coin" },
        search: "?intent=deposit&loanCurrencyId=ethereum/erc20/usd__coin",
      });
    });

    it("creates myledger route", () => {
      const parsed = parseDeepLink("ledgerwallet://myledger?installApp=bitcoin");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "myledger",
        installApp: "bitcoin",
      });
    });

    it("creates swap route", () => {
      const parsed = parseDeepLink("ledgerwallet://swap?fromToken=btc&toToken=eth&amountFrom=1");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "swap",
        amountFrom: "1",
        fromToken: "btc",
        toToken: "eth",
        affiliate: undefined,
        fromPath: undefined,
      });
    });

    it("creates swap route with fromPath", () => {
      const parsed = parseDeepLink(
        "ledgerwallet://swap?fromToken=btc&toToken=eth&fromPath=%2Fmarket",
      );
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "swap",
        amountFrom: undefined,
        fromToken: "btc",
        toToken: "eth",
        affiliate: undefined,
        fromPath: "/market",
      });
    });

    it("creates swap history route with swapId", () => {
      const parsed = parseDeepLink("ledgerwallet://swap/history?swapId=abc-123");
      const route = createRoute(parsed);

      expect(route).toEqual({ type: "swap", history: true, swapId: "abc-123" });
    });

    it("creates bridge route", () => {
      const parsed = parseDeepLink("ledgerwallet://bridge?origin=https://example.com&appName=Test");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "bridge",
        origin: "https://example.com",
        appName: "Test",
      });
    });

    it("creates send route", () => {
      const parsed = parseDeepLink("ledgerwallet://send?currency=eth&recipient=0x123&amount=1.5");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "send",
        currency: "eth",
        recipient: "0x123",
        amount: "1.5",
      });
    });

    it("creates receive route", () => {
      const parsed = parseDeepLink("ledgerwallet://receive?currency=btc");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "receive",
        currency: "btc",
        recipient: undefined,
        amount: undefined,
      });
    });

    it("creates delegate route", () => {
      const parsed = parseDeepLink("ledgerwallet://delegate?currency=tezos");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "delegate",
        currency: "tezos",
        recipient: undefined,
        amount: undefined,
      });
    });

    it("creates settings route", () => {
      const parsed = parseDeepLink("ledgerwallet://settings/experimental");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "settings",
        path: "experimental",
      });
    });

    it("creates card route", () => {
      const parsed = parseDeepLink("ledgerwallet://card?param=value");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "card",
        query: { param: "value" },
      });
    });

    it("creates discover route", () => {
      const parsed = parseDeepLink("ledgerwallet://discover/paraswap?accountId=123");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "discover",
        path: "paraswap",
        query: { accountId: "123" },
        search: "?accountId=123",
      });
    });

    it("creates predictions route", () => {
      const parsed = parseDeepLink("ledgerwallet://predictions");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "predictions",
        query: {},
      });
    });

    it("creates predictions route with an event slug", () => {
      const parsed = parseDeepLink("ledgerwallet://predictions?eventSlug=will-btc-hit-100k");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "predictions",
        query: { eventSlug: "will-btc-hit-100k" },
      });
    });

    it("creates wc route", () => {
      const parsed = parseDeepLink("ledgerwallet://wc?uri=wc:test123");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "wc",
        uri: "wc:test123",
        query: { uri: "wc:test123" },
      });
    });

    it("creates market route", () => {
      const parsed = parseDeepLink("ledgerwallet://market/bitcoin");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "market",
        path: "bitcoin",
      });
    });

    it("creates market route with a category param", () => {
      const parsed = parseDeepLink("ledgerwallet://market?category=stocks");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "market",
        path: "",
        category: "stocks",
      });
    });

    it("creates asset route", () => {
      const parsed = parseDeepLink("ledgerwallet://asset/ethereum");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "asset",
        path: "ethereum",
      });
    });

    it("creates recover route", () => {
      const parsed = parseDeepLink("ledgerwallet://recover/protect-setup?step=1");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "recover",
        path: "protect-setup",
        search: "?step=1",
      });
    });

    it("creates recover-restore-flow route", () => {
      const parsed = parseDeepLink("ledgerwallet://recover-restore-flow");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "recover-restore-flow",
      });
    });

    it("creates post-onboarding route", () => {
      const parsed = parseDeepLink("ledgerwallet://post-onboarding?device=stax");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "post-onboarding",
        device: "stax",
      });
    });

    it("creates ledgersync route", () => {
      const parsed = parseDeepLink("ledgerwallet://ledgersync");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "ledgersync",
      });
    });

    it("creates paytab route", () => {
      const parsed = parseDeepLink("ledgerlive://paytab");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "paytab",
        code: undefined,
      });
    });

    it("creates paytab route with the Card login authorization code", () => {
      const parsed = parseDeepLink("ledgerlive://paytab?code=auth-code&app_id=app-value");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "paytab",
        code: "auth-code",
        appId: "app-value",
      });
    });

    it("creates paytab route with the authorization code and the attempt state", () => {
      const parsed = parseDeepLink("ledgerlive://paytab?code=auth-code&state=attempt-state");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "paytab",
        code: "auth-code",
        state: "attempt-state",
      });
    });

    it("creates contacts route", () => {
      const parsed = parseDeepLink("ledgerlive://contacts");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "contacts",
      });
    });

    it("creates product tour route", () => {
      const parsed = parseDeepLink("ledgerlive://product-tour");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "product-tour",
      });
    });

    it("creates generic awareness modal route", () => {
      const parsed = parseDeepLink("ledgerwallet://generic-awareness-modal");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "generic-awareness-modal",
      });
    });

    it("creates generic awareness modal route with id from query", () => {
      const parsed = parseDeepLink("ledgerwallet://generic-awareness-modal?id=welcome-v2");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "generic-awareness-modal",
        id: "welcome-v2",
      });
    });

    it("creates default route for unknown URLs", () => {
      const parsed = parseDeepLink("ledgerwallet://unknown-route");
      const route = createRoute(parsed);

      expect(route).toEqual({
        type: "default",
      });
    });
  });
});
