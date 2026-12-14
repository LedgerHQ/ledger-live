import { mockSwapOperation } from "@domain/entity-agent-intent/schema.mock";
import { SwapBlockedError } from "./errors";
import {
  checkSwapQuote,
  prepareSwap,
  type AggregatorTransaction,
  type DexTransaction,
  type SwapPreparationPorts,
} from "./prepareSwap";
import { SWAP_PROVIDERS, type SwapProviderRegistry } from "./swapProviders";

const ETH = "ethereum";
const USDC = "ethereum/erc20/usd__coin";
const USDT = "ethereum/erc20/usd_tether__erc20_";
const SENDER = "0x1111111111111111111111111111111111111111";
const AGGREGATOR_ROUTER = "0x2222222222222222222222222222222222222222";
const ONEINCH_ROUTER = "0x111111125421ca6dc452d289314280a0f8842a65";
const VELORA_ROUTER = "0x6a000f20005980200259b80c5102003040001068";
const OKX_ROUTER = "0x8feab81d36e7576107d5de0758c1b839be31b4f6";
const OKX_APPROVAL_PROXY = "0x40aa958dd87fc8305b97f2ba922cddca374bcd7f";
const USDT_CONTRACT = "0xdac17f958d2ee523a2206206994597c13d831ec7";
const NEVER_ABORTED = new AbortController().signal;

const ethToUsdcThroughLifi = mockSwapOperation({
  network: "ethereum",
  sender: SENDER,
  fromAsset: ETH,
  toAsset: USDC,
  fromAmount: "0.1",
  toAmount: "260",
  provider: "lifi",
});

const usdtToEthThroughOneinch = mockSwapOperation({
  network: "ethereum",
  sender: SENDER,
  fromAsset: USDT,
  toAsset: ETH,
  fromAmount: "1",
  toAmount: "0.00036",
  provider: "oneinch",
});

const allowanceFor = (spender: string) => ({
  isApproved: true,
  approvedAmount: "1000000",
  approvalTransaction: {
    to: USDT_CONTRACT,
    calldata: `0x095ea7b3${spender.slice(2).padStart(64, "0")}${"0".repeat(64)}`,
  },
});

const quoteRow = (overrides: Record<string, unknown> = {}) => ({
  provider: "lifi",
  providerType: "CEX",
  type: "float",
  amountFrom: 0.1,
  amountTo: 266.4,
  slippage: 2,
  networkFees: { gasLimit: "470843" },
  ...overrides,
});

const dexQuoteRow = (overrides: Record<string, unknown> = {}) =>
  quoteRow({
    provider: "oneinch",
    providerType: "DEX",
    amountFrom: 1,
    amountTo: 0.000367,
    slippage: 2.5,
    networkFees: { gasLimit: "186221" },
    tokenAllowanceData: allowanceFor(ONEINCH_ROUTER),
    ...overrides,
  });

function ports(
  overrides: Partial<SwapPreparationPorts> = {},
  row: Record<string, unknown> = quoteRow(),
) {
  return {
    fetchQuoteRows: jest.fn<Promise<unknown>, Parameters<SwapPreparationPorts["fetchQuoteRows"]>>(
      overrides.fetchQuoteRows ?? (() => Promise.resolve([row])),
    ),
    requestAggregatorTransaction: jest.fn<
      Promise<AggregatorTransaction>,
      Parameters<SwapPreparationPorts["requestAggregatorTransaction"]>
    >(
      overrides.requestAggregatorTransaction ??
        (() => Promise.resolve({ recipient: AGGREGATOR_ROUTER, data: "0xfeed" })),
    ),
    buildDexTransaction: jest.fn<
      Promise<DexTransaction>,
      Parameters<SwapPreparationPorts["buildDexTransaction"]>
    >(
      overrides.buildDexTransaction ??
        (() =>
          Promise.resolve({
            recipient: ONEINCH_ROUTER,
            data: "0xabcd",
            value: 0n,
            gasEstimate: 195_046,
          })),
    ),
    tokenDecimals: jest.fn<Promise<number>, Parameters<SwapPreparationPorts["tokenDecimals"]>>(
      overrides.tokenDecimals ?? (() => Promise.resolve(6)),
    ),
    providers: overrides.providers,
  };
}

async function blocked(preparation: Promise<unknown>): Promise<SwapBlockedError> {
  const error = await preparation.then(
    () => undefined,
    (cause: unknown) => cause,
  );
  expect(error).toBeInstanceOf(SwapBlockedError);
  return error as SwapBlockedError;
}

describe("prepareSwap through an aggregator", () => {
  it("should return the refreshed quote with the craft parameters", async () => {
    const swapPorts = ports();

    const prepared = await prepareSwap(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED);

    expect(prepared.quote).toMatchObject({ provider: "lifi", toAmount: "266.4" });
    expect(prepared.craftParameters).toEqual({
      recipient: AGGREGATOR_ROUTER,
      data: "0xfeed",
      amount: 100_000_000_000_000_000n,
      gasLimit: 612_096,
    });
    expect(swapPorts.fetchQuoteRows).toHaveBeenCalledWith(
      { from: ETH, to: USDC, amountFrom: "0.1", sender: SENDER, provider: "lifi" },
      NEVER_ABORTED,
    );
    expect(swapPorts.buildDexTransaction).not.toHaveBeenCalled();
  });

  it.each([
    ["bare hex, as the SDK writes it", "11".repeat(20)],
    ["checksummed", `0x${"1A".repeat(20)}`],
  ])("should give the Swap API a lowercase 0x sender signed as %s", async (_, sender) => {
    const swapPorts = ports();

    await prepareSwap({ ...ethToUsdcThroughLifi, sender }, swapPorts, NEVER_ABORTED);

    const expected = `0x${sender.replace(/^0x/, "").toLowerCase()}`;
    expect(swapPorts.fetchQuoteRows).toHaveBeenCalledWith(
      expect.objectContaining({ sender: expected }),
      NEVER_ABORTED,
    );
    expect(swapPorts.requestAggregatorTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ sender: expected }),
      NEVER_ABORTED,
    );
  });

  it("should treat an agent's <network>/native as the bare currency id", async () => {
    const swapPorts = ports();

    const prepared = await prepareSwap(
      { ...ethToUsdcThroughLifi, fromAsset: "ethereum/native" },
      swapPorts,
      NEVER_ABORTED,
    );

    expect(swapPorts.fetchQuoteRows).toHaveBeenCalledWith(
      expect.objectContaining({ from: ETH }),
      NEVER_ABORTED,
    );
    expect(prepared.craftParameters.amount).toBe(100_000_000_000_000_000n);
  });

  it("should pay a native sale as the call's value, exact to the wei, without asking for decimals", async () => {
    const swapPorts = ports();

    const prepared = await prepareSwap(
      { ...ethToUsdcThroughLifi, fromAmount: "12.000000000000000001" },
      swapPorts,
      NEVER_ABORTED,
    );

    expect(prepared.craftParameters.amount).toBe(12_000_000_000_000_000_001n);
    expect(swapPorts.tokenDecimals).not.toHaveBeenCalled();
  });

  it("should give the provider a token amount in the token's own base units, and send no value", async () => {
    const swapPorts = ports();

    const prepared = await prepareSwap(
      { ...ethToUsdcThroughLifi, fromAsset: USDC, toAsset: ETH, fromAmount: "2664.5" },
      swapPorts,
      NEVER_ABORTED,
    );

    expect(swapPorts.tokenDecimals).toHaveBeenCalledWith(USDC, NEVER_ABORTED);
    expect(swapPorts.requestAggregatorTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amountFromUnits: 2_664_500_000n }),
      NEVER_ABORTED,
    );
    expect(prepared.craftParameters.amount).toBe(0n);
  });

  it("should send no value when the router pulls even the native coin through an allowance", async () => {
    const swapPorts = ports({}, quoteRow({ tokenAllowanceData: { isApproved: true } }));

    const prepared = await prepareSwap(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED);

    expect(prepared.craftParameters.amount).toBe(0n);
  });

  it.each([undefined, "0", "-5", "abc", "1.5"])(
    "should block a quote with the gas limit %j",
    async gasLimit => {
      const swapPorts = ports({}, quoteRow({ networkFees: { gasLimit } }));

      const error = await blocked(prepareSwap(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED));

      expect(error).toMatchObject({ reason: "quote_unavailable", fromQuoteRequest: true });
      expect(swapPorts.requestAggregatorTransaction).not.toHaveBeenCalled();
    },
  );

  it("should block an amount finer than the source token can hold", async () => {
    const swapPorts = ports();

    const error = await blocked(
      prepareSwap(
        { ...ethToUsdcThroughLifi, fromAsset: USDC, fromAmount: "0.0000001" },
        swapPorts,
        NEVER_ABORTED,
      ),
    );

    expect(error.reason).toBe("amount_out_of_range");
    expect(swapPorts.requestAggregatorTransaction).not.toHaveBeenCalled();
  });

  it("should block when the source token's decimals cannot be loaded", async () => {
    const swapPorts = ports({ tokenDecimals: () => Promise.reject(new Error("catalog down")) });

    const error = await blocked(
      prepareSwap({ ...ethToUsdcThroughLifi, fromAsset: USDC }, swapPorts, NEVER_ABORTED),
    );

    expect(error.reason).toBe("quote_unavailable");
  });

  it("should block a transaction request that failed, without marking it a failed quote", async () => {
    const swapPorts = ports({
      requestAggregatorTransaction: () => Promise.reject(new Error("503")),
    });

    const error = await blocked(prepareSwap(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED));

    expect(error.reason).toBe("quote_unavailable");
    expect(error.fromQuoteRequest).toBe(false);
  });

  it("should keep a block the transaction request reported", async () => {
    const swapPorts = ports({
      requestAggregatorTransaction: () =>
        Promise.reject(new SwapBlockedError("unsupported_provider")),
    });

    expect(
      (await blocked(prepareSwap(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED))).reason,
    ).toBe("unsupported_provider");
  });
});

describe("prepareSwap with a quote that cannot be swapped", () => {
  it("should mark a pair the provider has no quote for as a failed quote request", async () => {
    const swapPorts = ports({}, quoteRow({ provider: "changelly" }));

    const error = await blocked(prepareSwap(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED));

    expect(error.reason).toBe("no_route");
    expect(error.fromQuoteRequest).toBe(true);
    expect(swapPorts.requestAggregatorTransaction).not.toHaveBeenCalled();
  });

  it("should block an unreachable Swap API as a failed quote request", async () => {
    const swapPorts = ports({ fetchQuoteRows: () => Promise.reject(new Error("offline")) });

    const error = await blocked(prepareSwap(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED));

    expect(error.reason).toBe("quote_unavailable");
    expect(error.fromQuoteRequest).toBe(true);
  });

  it("should let an abort through as it is", async () => {
    const controller = new AbortController();
    const abort = new Error("aborted");
    const swapPorts = ports({
      fetchQuoteRows: () => {
        controller.abort();
        return Promise.reject(abort);
      },
    });

    await expect(prepareSwap(ethToUsdcThroughLifi, swapPorts, controller.signal)).rejects.toBe(
      abort,
    );
  });

  it("should block a token that needs an on-chain approval first", async () => {
    const swapPorts = ports({}, quoteRow({ tokenAllowanceData: { isApproved: false } }));

    const error = await blocked(prepareSwap(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED));

    expect(error.reason).toBe("approval_required");
    expect(swapPorts.requestAggregatorTransaction).not.toHaveBeenCalled();
  });

  it("should name the permit, which cannot be signed, before the approval the quote also needs", async () => {
    const swapPorts = ports(
      {},
      quoteRow({
        provider: "uniswap",
        providerType: "DEX",
        tokenAllowanceData: { isApproved: false },
        customFields: { permitData: { spender: "0x1" } },
      }),
    );

    const error = await blocked(
      prepareSwap({ ...ethToUsdcThroughLifi, provider: "uniswap" }, swapPorts, NEVER_ABORTED),
    );

    expect(error.reason).toBe("permit_required");
  });

  it.each(["uniswap", "newdex", "constructor"])(
    "should block the DEX %s, which has no endpoint here, before its approval",
    async provider => {
      const swapPorts = ports(
        {},
        quoteRow({ provider, providerType: "DEX", tokenAllowanceData: { isApproved: false } }),
      );

      const error = await blocked(
        prepareSwap({ ...ethToUsdcThroughLifi, provider }, swapPorts, NEVER_ABORTED),
      );

      expect(error.reason).toBe("unsupported_provider");
      expect(swapPorts.buildDexTransaction).not.toHaveBeenCalled();
      expect(swapPorts.requestAggregatorTransaction).not.toHaveBeenCalled();
    },
  );
});

describe("prepareSwap through a native DEX", () => {
  it("should build at the provider's endpoint and craft with its estimate plus the margin", async () => {
    const swapPorts = ports({}, dexQuoteRow({ networkFees: undefined }));

    const prepared = await prepareSwap(usdtToEthThroughOneinch, swapPorts, NEVER_ABORTED);

    expect(prepared.craftParameters).toEqual({
      recipient: ONEINCH_ROUTER,
      data: "0xabcd",
      amount: 0n,
      gasLimit: 292_569,
    });
    expect(swapPorts.buildDexTransaction).toHaveBeenCalledWith(
      {
        provider: "oneinch",
        from: USDT,
        to: ETH,
        amountFrom: "1",
        sender: SENDER,
        quote: prepared.quote,
      },
      NEVER_ABORTED,
    );
    expect(swapPorts.requestAggregatorTransaction).not.toHaveBeenCalled();
  });

  it("should quote and build with the registry key of a provider the agent spelled differently", async () => {
    const swapPorts = ports({}, dexQuoteRow({ provider: "oneinch" }));

    await prepareSwap({ ...usdtToEthThroughOneinch, provider: "1inch" }, swapPorts, NEVER_ABORTED);

    expect(swapPorts.fetchQuoteRows).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "oneinch" }),
      NEVER_ABORTED,
    );
    expect(swapPorts.buildDexTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "oneinch" }),
      NEVER_ABORTED,
    );
  });

  it("should fall back to the default gas limit when the provider gives no estimate", async () => {
    const swapPorts = ports(
      {
        buildDexTransaction: () =>
          Promise.resolve({
            recipient: ONEINCH_ROUTER,
            data: "0xabcd",
            value: 0n,
            gasEstimate: undefined,
          }),
      },
      dexQuoteRow(),
    );

    const prepared = await prepareSwap(usdtToEthThroughOneinch, swapPorts, NEVER_ABORTED);

    expect(prepared.craftParameters.gasLimit).toBe(3_000_000);
  });

  it("should send a quote that is not a DEX's to the generic endpoint, even from a DEX provider", async () => {
    const swapPorts = ports(
      {},
      dexQuoteRow({ providerType: "CEX", networkFees: { gasLimit: "1" } }),
    );

    await prepareSwap(usdtToEthThroughOneinch, swapPorts, NEVER_ABORTED);

    expect(swapPorts.requestAggregatorTransaction).toHaveBeenCalledTimes(1);
    expect(swapPorts.buildDexTransaction).not.toHaveBeenCalled();
  });

  it("should build at the endpoint of a provider the injected registry gives one", async () => {
    const providers: SwapProviderRegistry = {
      ...SWAP_PROVIDERS,
      newdex: { displayName: "NewDex", dex: { checkQuote: () => undefined, swapBody: () => ({}) } },
    };
    const swapPorts = {
      ...ports({}, dexQuoteRow({ provider: "newdex", tokenAllowanceData: undefined })),
      providers,
    };

    await prepareSwap({ ...usdtToEthThroughOneinch, provider: "newdex" }, swapPorts, NEVER_ABORTED);

    expect(swapPorts.buildDexTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "newdex" }),
      NEVER_ABORTED,
    );
  });

  it("should block a quote without the slippage the 1inch endpoint needs", async () => {
    const swapPorts = ports({}, dexQuoteRow({ slippage: undefined }));

    const error = await blocked(prepareSwap(usdtToEthThroughOneinch, swapPorts, NEVER_ABORTED));

    expect(error.reason).toBe("quote_unavailable");
    expect(swapPorts.buildDexTransaction).not.toHaveBeenCalled();
  });

  it("should block a failed DEX build without crafting anything", async () => {
    const swapPorts = ports(
      { buildDexTransaction: () => Promise.reject(new Error("500")) },
      dexQuoteRow(),
    );

    expect(
      (await blocked(prepareSwap(usdtToEthThroughOneinch, swapPorts, NEVER_ABORTED))).reason,
    ).toBe("quote_unavailable");
  });

  describe("the router the call goes to", () => {
    const routedTo = (recipient: string) =>
      ports(
        {
          buildDexTransaction: () =>
            Promise.resolve({ recipient, data: "0xabcd", value: 0n, gasEstimate: 195_046 }),
        },
        dexQuoteRow(),
      );

    it("should block a router that is not the contract the allowance names", async () => {
      const error = await blocked(
        prepareSwap(usdtToEthThroughOneinch, routedTo(AGGREGATOR_ROUTER), NEVER_ABORTED),
      );

      expect(error.reason).toBe("quote_unavailable");
      expect(error.message).toContain("allowance");
    });

    it("should compare the router whatever its case", async () => {
      const checksummed = `0x${ONEINCH_ROUTER.slice(2).toUpperCase()}`;

      await expect(
        prepareSwap(usdtToEthThroughOneinch, routedTo(checksummed), NEVER_ABORTED),
      ).resolves.toBeDefined();
    });

    it("should not compare the router when the quote names no allowance", async () => {
      const swapPorts = ports(
        {
          buildDexTransaction: () =>
            Promise.resolve({
              recipient: AGGREGATOR_ROUTER,
              data: "0xabcd",
              value: 0n,
              gasEstimate: 195_046,
            }),
        },
        dexQuoteRow({ tokenAllowanceData: undefined }),
      );

      await expect(
        prepareSwap({ ...usdtToEthThroughOneinch }, swapPorts, NEVER_ABORTED),
      ).resolves.toBeDefined();
    });
  });

  describe("the native value the call carries", () => {
    const ethToUsdtThroughOneinch = { ...usdtToEthThroughOneinch, fromAsset: ETH, toAsset: USDT };
    const paying = (value: bigint, row = dexQuoteRow({ tokenAllowanceData: undefined })) =>
      ports(
        {
          buildDexTransaction: () =>
            Promise.resolve({
              recipient: ONEINCH_ROUTER,
              data: "0xabcd",
              value,
              gasEstimate: 195_046,
            }),
        },
        row,
      );

    it("should craft a native sale with the provider's value, the amount sold in wei", async () => {
      const prepared = await prepareSwap(
        { ...ethToUsdtThroughOneinch, fromAmount: "0.012345678901234567" },
        paying(12_345_678_901_234_567n),
        NEVER_ABORTED,
      );

      expect(prepared.craftParameters.amount).toBe(12_345_678_901_234_567n);
    });

    it.each([
      ["more than", 1_000_000_000_000_000_001n],
      ["less than", 999_999_999_999_999_999n],
      ["none of", 0n],
    ])("should block a native sale whose call carries %s the amount sold", async (_, value) => {
      const error = await blocked(
        prepareSwap(ethToUsdtThroughOneinch, paying(value), NEVER_ABORTED),
      );

      expect(error.reason).toBe("value_mismatch");
    });

    it("should block a token sale whose call would send any native value", async () => {
      const error = await blocked(
        prepareSwap(usdtToEthThroughOneinch, paying(1n, dexQuoteRow()), NEVER_ABORTED),
      );

      expect(error.reason).toBe("value_mismatch");
    });
  });

  describe("Velora", () => {
    const veloraRow = (priceRoute: unknown) =>
      dexQuoteRow({
        provider: "velora",
        slippage: 2,
        tokenAllowanceData: allowanceFor(VELORA_ROUTER),
        customFields: { "@type": "VeloraSwapCustomFields", priceRoute },
      });
    const veloraPorts = (priceRoute: unknown) =>
      ports(
        {
          buildDexTransaction: () =>
            Promise.resolve({
              recipient: VELORA_ROUTER,
              data: "0xbeef",
              value: 0n,
              gasEstimate: 387_672,
            }),
        },
        veloraRow(priceRoute),
      );
    const usdtToEthThroughVelora = { ...usdtToEthThroughOneinch, provider: "velora" };

    it.each([
      [
        "as JSON text, as the Swap API sends it",
        JSON.stringify({ srcToken: "0xa", destToken: "0xb" }),
      ],
      ["as an object", { srcToken: "0xa", destToken: "0xb" }],
    ])("should build with a route written %s", async (_, priceRoute) => {
      const prepared = await prepareSwap(
        usdtToEthThroughVelora,
        veloraPorts(priceRoute),
        NEVER_ABORTED,
      );

      expect(prepared.craftParameters).toEqual({
        recipient: VELORA_ROUTER,
        data: "0xbeef",
        amount: 0n,
        gasLimit: 581_508,
      });
    });

    it.each([
      ["malformed JSON", "{"],
      ["a route without its tokens", JSON.stringify({ hmac: "x" })],
      ["no route", undefined],
    ])("should block a quote with %s", async (_, priceRoute) => {
      const swapPorts = veloraPorts(priceRoute);

      const error = await blocked(prepareSwap(usdtToEthThroughVelora, swapPorts, NEVER_ABORTED));

      expect(error.reason).toBe("quote_unavailable");
      expect(swapPorts.buildDexTransaction).not.toHaveBeenCalled();
    });
  });

  describe("OKX, approved at a proxy rather than at its router", () => {
    const usdtToEthThroughOkx = { ...usdtToEthThroughOneinch, provider: "okx" };
    const okxRow = (customFields: Record<string, unknown>) =>
      dexQuoteRow({
        provider: "okx",
        slippage: undefined,
        tokenAllowanceData: allowanceFor(OKX_APPROVAL_PROXY),
        customFields,
      });
    const okxPorts = (customFields: Record<string, unknown>, value = 0n) =>
      ports(
        {
          buildDexTransaction: () =>
            Promise.resolve({
              recipient: OKX_ROUTER,
              data: "0x0d5f0e3b",
              value,
              gasEstimate: 388_480,
            }),
        },
        okxRow(customFields),
      );
    const routeForSender = {
      quoteData: {},
      userWalletAddress: SENDER.toUpperCase().replace("0X", "0x"),
    };

    it("should craft at the router although the allowance names the proxy, and need no slippage", async () => {
      const prepared = await prepareSwap(
        usdtToEthThroughOkx,
        okxPorts(routeForSender),
        NEVER_ABORTED,
      );

      expect(prepared.craftParameters).toEqual({
        recipient: OKX_ROUTER,
        data: "0x0d5f0e3b",
        amount: 0n,
        gasLimit: 582_720,
      });
    });

    it("should still block a token sale whose call carries native value", async () => {
      const error = await blocked(
        prepareSwap(usdtToEthThroughOkx, okxPorts(routeForSender, 1n), NEVER_ABORTED),
      );

      expect(error.reason).toBe("value_mismatch");
    });

    it.each([
      ["no route", { userWalletAddress: SENDER }],
      ["another wallet", { quoteData: {}, userWalletAddress: AGGREGATOR_ROUTER }],
    ])("should block a quote built with %s", async (_, customFields) => {
      const swapPorts = okxPorts(customFields);

      const error = await blocked(prepareSwap(usdtToEthThroughOkx, swapPorts, NEVER_ABORTED));

      expect(error.reason).toBe("quote_unavailable");
      expect(swapPorts.buildDexTransaction).not.toHaveBeenCalled();
    });

    it("should keep the router check for a provider approved at its router", async () => {
      const swapPorts = ports(
        {
          buildDexTransaction: () =>
            Promise.resolve({
              recipient: OKX_APPROVAL_PROXY,
              data: "0xabcd",
              value: 0n,
              gasEstimate: 195_046,
            }),
        },
        dexQuoteRow(),
      );

      expect(
        (await blocked(prepareSwap(usdtToEthThroughOneinch, swapPorts, NEVER_ABORTED))).reason,
      ).toBe("quote_unavailable");
    });
  });
});

describe("checkSwapQuote", () => {
  it("should give the live quote and why it blocks, without building a transaction", async () => {
    const swapPorts = ports({}, quoteRow({ tokenAllowanceData: { isApproved: false } }));

    const checked = await checkSwapQuote(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED);

    expect(checked.blockReason).toBe("approval_required");
    expect(checked.quote.provider).toBe("lifi");
    expect(swapPorts.requestAggregatorTransaction).not.toHaveBeenCalled();
    expect(swapPorts.tokenDecimals).not.toHaveBeenCalled();
  });

  it("should give no reason for a quote the swap can be signed from", async () => {
    const checked = await checkSwapQuote(ethToUsdcThroughLifi, ports(), NEVER_ABORTED);

    expect(checked.blockReason).toBeUndefined();
  });

  it("should fail an aggregator quote without a usable gas limit as a quote request failure", async () => {
    const swapPorts = ports({}, quoteRow({ networkFees: {} }));

    const error = await blocked(checkSwapQuote(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED));

    expect(error).toMatchObject({ reason: "quote_unavailable", fromQuoteRequest: true });
  });

  it("should not need a gas limit from a DEX quote, which its own endpoint estimates", async () => {
    const swapPorts = ports({}, dexQuoteRow({ networkFees: {} }));

    const checked = await checkSwapQuote(usdtToEthThroughOneinch, swapPorts, NEVER_ABORTED);

    expect(checked.blockReason).toBeUndefined();
  });

  it.each([
    ["1inch without slippage", usdtToEthThroughOneinch, dexQuoteRow({ slippage: undefined })],
    [
      "Velora without a route",
      { ...usdtToEthThroughOneinch, provider: "velora" },
      dexQuoteRow({ provider: "velora", tokenAllowanceData: allowanceFor(VELORA_ROUTER) }),
    ],
    [
      "OKX built for another wallet",
      { ...usdtToEthThroughOneinch, provider: "okx" },
      dexQuoteRow({
        provider: "okx",
        tokenAllowanceData: allowanceFor(OKX_APPROVAL_PROXY),
        customFields: { quoteData: {}, userWalletAddress: AGGREGATOR_ROUTER },
      }),
    ],
  ])("should fail a quote from %s as a quote request failure", async (_, operation, row) => {
    const error = await blocked(checkSwapQuote(operation, ports({}, row), NEVER_ABORTED));

    expect(error).toMatchObject({ reason: "quote_unavailable", fromQuoteRequest: true });
  });

  it("should mark a quote that could not be loaded as a quote request failure", async () => {
    const swapPorts = ports({ fetchQuoteRows: () => Promise.reject(new Error("offline")) });

    const error = await blocked(checkSwapQuote(ethToUsdcThroughLifi, swapPorts, NEVER_ABORTED));

    expect(error).toMatchObject({ reason: "quote_unavailable", fromQuoteRequest: true });
  });
});
