import type { AgentIntentDexSwapArgs } from "@domain/api-agent-intent";
import { SwapBlockedError } from "./errors";
import type { DexTransactionRequest, SwapQuote } from "./swapQuote";
import { swapTransactionPorts, type SwapTransactionEndpoints } from "./swapTransactions";

const SENDER = "0x1111111111111111111111111111111111111111";
const ROUTER = "0x111111125421ca6dc452d289314280a0f8842a65";
const NEVER_ABORTED = new AbortController().signal;
const VELORA_ROUTE = JSON.stringify({ srcToken: "0xdac1", destToken: "0xeeee", hmac: "signed" });

const quote = (overrides: Partial<SwapQuote> = {}): SwapQuote => ({
  provider: "oneinch",
  providerType: "DEX",
  type: "float",
  fromAmount: "10",
  toAmount: "0.003",
  slippage: 1,
  approvalRequired: false,
  ...overrides,
});

const dexRequest = (overrides: Partial<DexTransactionRequest> = {}): DexTransactionRequest => ({
  from: "ethereum/erc20/usd_tether__erc20_",
  to: "ethereum",
  amountFrom: "10",
  sender: SENDER,
  provider: "oneinch",
  quote: quote(),
  ...overrides,
});

function endpoints(answer: unknown = {}) {
  return {
    buildDexSwap: jest.fn<Promise<unknown>, Parameters<SwapTransactionEndpoints["buildDexSwap"]>>(
      () => Promise.resolve(answer),
    ),
    requestSwapTransaction: jest.fn<
      Promise<unknown>,
      Parameters<SwapTransactionEndpoints["requestSwapTransaction"]>
    >(() => Promise.resolve(answer)),
  };
}

const dexAnswer = (swapResponse: Record<string, unknown>) => ({
  swapResponse: { to: ROUTER, data: "0xabcd", value: 0, gasLimit: 195046, ...swapResponse },
});

async function postedDexArgs(request: DexTransactionRequest): Promise<AgentIntentDexSwapArgs> {
  const swapApi = endpoints(dexAnswer({}));
  await swapTransactionPorts(swapApi).buildDexTransaction(request, NEVER_ABORTED);
  return swapApi.buildDexSwap.mock.calls[0][0];
}

describe("swapTransactionPorts", () => {
  describe("a native DEX", () => {
    it("should post 1inch the pair, the human amount and the quote's slippage", async () => {
      expect(await postedDexArgs(dexRequest())).toEqual({
        provider: "oneinch",
        body: {
          "@type": "OneInchSwapCustomFields",
          ledgerIdFrom: "ethereum/erc20/usd_tether__erc20_",
          ledgerIdTo: "ethereum",
          address: SENDER,
          amount: "10",
          slippage: 1,
        },
      });
    });

    it("should post Velora its signed route back unchanged, with the route's two tokens", async () => {
      const veloraQuote = quote({ provider: "velora", customFields: { priceRoute: VELORA_ROUTE } });

      expect(await postedDexArgs(dexRequest({ provider: "velora", quote: veloraQuote }))).toEqual({
        provider: "velora",
        body: {
          "@type": "VeloraSwapCustomFields",
          ledgerIdFrom: "ethereum/erc20/usd_tether__erc20_",
          srcToken: "0xdac1",
          destToken: "0xeeee",
          userAddress: SENDER,
          receiverAddress: SENDER,
          originAddress: null,
          amountFrom: "10",
          slippage: 1,
          priceRoute: VELORA_ROUTE,
          swapResponse: null,
        },
      });
    });

    it("should post OKX the quote's own route for this wallet", async () => {
      const route = { quoteData: { routerResult: {} }, userWalletAddress: SENDER };
      const okxQuote = quote({ provider: "okx", slippage: undefined, customFields: route });

      expect(await postedDexArgs(dexRequest({ provider: "okx", quote: okxQuote }))).toEqual({
        provider: "okx",
        body: route,
      });
    });

    it("should keep a native value past 2^53 exact", async () => {
      const swapApi = endpoints(dexAnswer({ value: "12345678901234567" }));

      const transaction = await swapTransactionPorts(swapApi).buildDexTransaction(
        dexRequest({ from: "ethereum", to: "ethereum/erc20/usd__coin" }),
        NEVER_ABORTED,
      );

      expect(transaction).toEqual({
        recipient: ROUTER,
        data: "0xabcd",
        value: 12_345_678_901_234_567n,
        gasEstimate: 195_046,
      });
    });

    it("should leave the gas estimate out when the provider gave none it could use", async () => {
      const swapApi = endpoints(dexAnswer({ gasLimit: 0 }));

      const transaction = await swapTransactionPorts(swapApi).buildDexTransaction(
        dexRequest(),
        NEVER_ABORTED,
      );

      expect(transaction.gasEstimate).toBeUndefined();
    });

    it.each([
      ["no swap response", {}],
      ["a router that is not an address", dexAnswer({ to: "0x1234" })],
      ["calldata that is not hex", dexAnswer({ data: "abcd" })],
      ["a value written as a decimal", dexAnswer({ value: 1.5 })],
      ["a negative value", dexAnswer({ value: -1 })],
    ])("should block an answer with %s", async (_, answer) => {
      const transaction = swapTransactionPorts(endpoints(answer)).buildDexTransaction(
        dexRequest(),
        NEVER_ABORTED,
      );

      await expect(transaction).rejects.toEqual(
        expect.objectContaining({ reason: "quote_unavailable" }),
      );
    });

    it("should not post for a provider that does not build at its own endpoint", async () => {
      const swapApi = endpoints();

      const transaction = swapTransactionPorts(swapApi).buildDexTransaction(
        dexRequest({ provider: "uniswap" }),
        NEVER_ABORTED,
      );

      await expect(transaction).rejects.toBeInstanceOf(SwapBlockedError);
      expect(swapApi.buildDexSwap).not.toHaveBeenCalled();
    });
  });

  describe("an aggregator", () => {
    const aggregatorRequest = {
      from: "ethereum",
      to: "ethereum/erc20/usd__coin",
      amountFrom: "0.5",
      sender: SENDER,
      provider: "lifi",
      amountFromUnits: 500_000_000_000_000_000n,
    };
    const calldataAnswer = (overrides: Record<string, unknown> = {}) => ({
      payinAddress: ROUTER,
      extraTransactionParametersType: "EVM_CALLDATA",
      extraTransactionParameters: "abcd",
      ...overrides,
    });

    it("should post the swap with its base units and read the router and calldata", async () => {
      const swapApi = endpoints(calldataAnswer());

      const transaction = await swapTransactionPorts(swapApi).requestAggregatorTransaction(
        aggregatorRequest,
        NEVER_ABORTED,
      );

      expect(swapApi.requestSwapTransaction).toHaveBeenCalledWith(aggregatorRequest, NEVER_ABORTED);
      expect(transaction).toEqual({ recipient: ROUTER, data: "0xabcd" });
    });

    it("should refuse a provider that answers without EVM calldata", async () => {
      const swapApi = endpoints(
        calldataAnswer({ extraTransactionParametersType: "PAYIN_ADDRESS" }),
      );

      const transaction = swapTransactionPorts(swapApi).requestAggregatorTransaction(
        aggregatorRequest,
        NEVER_ABORTED,
      );

      await expect(transaction).rejects.toEqual(
        expect.objectContaining({ reason: "unsupported_provider" }),
      );
    });

    it.each([
      ["a router that is not an address", calldataAnswer({ payinAddress: "bc1q" })],
      ["calldata that is not hex", calldataAnswer({ extraTransactionParameters: "0xabc" })],
    ])("should block an answer with %s", async (_, answer) => {
      const transaction = swapTransactionPorts(endpoints(answer)).requestAggregatorTransaction(
        aggregatorRequest,
        NEVER_ABORTED,
      );

      await expect(transaction).rejects.toEqual(
        expect.objectContaining({ reason: "quote_unavailable" }),
      );
    });
  });
});
