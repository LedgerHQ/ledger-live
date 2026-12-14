import {
  findSwapProvider,
  isSupportedQuoteProvider,
  quoteDexProvider,
  SWAP_PROVIDERS,
  swapProviderDisplayName,
  swapProviderIconUrl,
  swapProviderPluginAppName,
  swapsWithCalldata,
  type SwapProviderRegistry,
} from "./swapProviders";

const dexQuote = (provider: string) => ({ provider, providerType: "DEX" });
const aggregatorQuote = (provider: string) => ({ provider, providerType: "CEX" });

describe("findSwapProvider", () => {
  it("should find a provider by the Swap API's own key", () => {
    expect(findSwapProvider("oneinch")).toEqual({
      key: "oneinch",
      provider: SWAP_PROVIDERS.oneinch,
    });
  });

  it.each(["OneInch", " one inch ", "1inch", "1Inch"])(
    "should find 1inch written %j, under its own key",
    name => {
      expect(findSwapProvider(name)?.key).toBe("oneinch");
    },
  );

  it("should find LI.FI written with its dot", () => {
    expect(findSwapProvider("LI.FI")?.key).toBe("lifi");
  });

  it.each(["", "   ", "Unknown DEX", "constructor", "__proto__", "toString", "hasOwnProperty"])(
    "should know no provider named %j",
    name => {
      expect(findSwapProvider(name)).toBeUndefined();
    },
  );

  it("should read the registry it is given", () => {
    const registry: SwapProviderRegistry = { newdex: { displayName: "NewDex" } };

    expect(findSwapProvider("newdex", registry)?.provider.displayName).toBe("NewDex");
    expect(findSwapProvider("oneinch", registry)).toBeUndefined();
  });
});

describe("the built-in registry", () => {
  it("should build at their own endpoint for 1inch, Velora and OKX only, leaving Uniswap blocked", () => {
    const withEndpoint = Object.entries(SWAP_PROVIDERS)
      .filter(([, provider]) => provider.dex)
      .map(([key]) => key);

    expect(withEndpoint).toEqual(["oneinch", "velora", "okx"]);
  });

  it("should sign 1inch and Velora swaps with their plugin, and OKX and LI.FI with the Ethereum app", () => {
    expect(swapProviderPluginAppName("oneinch")).toBe("1inch");
    expect(swapProviderPluginAppName("1inch")).toBe("1inch");
    expect(swapProviderPluginAppName("velora")).toBe("Velora");
    expect(swapProviderPluginAppName("okx")).toBeUndefined();
    expect(swapProviderPluginAppName("lifi")).toBeUndefined();
  });

  it("should give a plugin or an approval proxy only to a provider that builds at its own endpoint", () => {
    for (const provider of Object.values(SWAP_PROVIDERS)) {
      if (provider.pluginAppName || provider.approvesProxy) expect(provider.dex).toBeDefined();
    }
  });

  it("should approve OKX at a proxy and no other provider", () => {
    const approvingAProxy = Object.entries(SWAP_PROVIDERS)
      .filter(([, provider]) => provider.approvesProxy)
      .map(([key]) => key);

    expect(approvingAProxy).toEqual(["okx"]);
  });
});

describe("isSupportedQuoteProvider", () => {
  it.each([
    [dexQuote("oneinch"), true],
    [dexQuote("uniswap"), false],
    [dexQuote("newdex"), false],
    [aggregatorQuote("lifi"), true],
    [aggregatorQuote("newcex"), true],
  ])("should support %j: %p", (quote, supported) => {
    expect(isSupportedQuoteProvider(quote)).toBe(supported);
  });
});

describe("quoteDexProvider", () => {
  it("should build a DEX quote at its provider's endpoint", () => {
    expect(quoteDexProvider(dexQuote("1inch"))?.key).toBe("oneinch");
  });

  it("should send a quote that is not a DEX's to the generic endpoint, even from a DEX provider", () => {
    expect(quoteDexProvider(aggregatorQuote("oneinch"))).toBeUndefined();
  });
});

describe("swapsWithCalldata", () => {
  it.each([
    [dexQuote("oneinch"), true],
    [dexQuote("okx"), true],
    [dexQuote("uniswap"), false],
    [aggregatorQuote("lifi"), true],
    [aggregatorQuote("changelly"), false],
  ])("should know whether %j swaps with calldata: %p", (quote, withCalldata) => {
    expect(swapsWithCalldata(quote)).toBe(withCalldata);
  });
});

describe("swapProviderIconUrl", () => {
  it("should point at the provider's boxed icon", () => {
    expect(swapProviderIconUrl("oneinch")).toBe(
      "https://cdn.live.ledger.com/icons/providers/boxed/oneinch.svg",
    );
  });

  it("should show ParaSwap with the Velora icon it was renamed to", () => {
    expect(swapProviderIconUrl("paraswap")).toBe(
      "https://cdn.live.ledger.com/icons/providers/boxed/velora.svg",
    );
  });

  it("should have no icon for an unknown provider", () => {
    expect(swapProviderIconUrl("newdex")).toBeUndefined();
  });
});

describe("swapProviderDisplayName", () => {
  it.each([
    ["oneinch", "1inch"],
    ["lifi", "LI.FI"],
    ["One Inch", "1inch"],
    [" newdex ", "newdex"],
  ])("should name %j %j", (name, displayName) => {
    expect(swapProviderDisplayName(name)).toBe(displayName);
  });
});
