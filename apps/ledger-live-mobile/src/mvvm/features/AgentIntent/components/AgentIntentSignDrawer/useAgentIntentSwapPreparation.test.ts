import { agentIntentSwapApi } from "@domain/api-agent-intent";
import { swapQuotesApi } from "@domain/api-swap-quotes";
import { mockSwapOperation } from "@domain/entity-agent-intent/schema.mock";
import { prepareSwap, type SwapPreparationPorts } from "@features/platform-agent-intent/swap";
import type { Account } from "@ledgerhq/types-live";
import { renderHook } from "@tests/test-renderer";
import { useAgentIntentSwapPreparation } from "./useAgentIntentSwapPreparation";

const mockDispatch = jest.fn();
const mockFindTokenById = jest.fn();
jest.mock("~/context/hooks", () => ({
  ...jest.requireActual("~/context/hooks"),
  useDispatch: () => mockDispatch,
}));
jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore", () => ({
  getCryptoAssetsStore: () => ({ findTokenById: mockFindTokenById }),
}));
jest.mock("@features/platform-agent-intent/swap", () => ({
  ...jest.requireActual("@features/platform-agent-intent/swap"),
  prepareSwap: jest.fn(),
}));

const ACCOUNT = { id: "js:2:ethereum:0x71C7" } as Account;
const SENDER = "0x71c7656ec7ab88b098defb751b7401b5f6d8976f";
const QUOTE_REQUEST = {
  from: "ethereum",
  to: "ethereum/erc20/usd__coin",
  amountFrom: "0.5",
  sender: SENDER,
  provider: "lifi",
};
const CRAFT_PARAMETERS = {
  recipient: "0x1111111111111111111111111111111111111111",
  data: "0xabcd",
  amount: 1n,
  gasLimit: 21_000,
};
const NEVER_ABORTED = new AbortController().signal;

function request(result: unknown) {
  return {
    unwrap: jest.fn(() => Promise.resolve(result)),
    abort: jest.fn(),
    unsubscribe: jest.fn(),
  };
}

async function preparedPorts(): Promise<SwapPreparationPorts> {
  jest
    .mocked(prepareSwap)
    .mockResolvedValue({ quote: {} as never, craftParameters: CRAFT_PARAMETERS });
  const { result } = renderHook(() => useAgentIntentSwapPreparation(mockSwapOperation(), ACCOUNT));
  await result.current!(NEVER_ABORTED);
  return jest.mocked(prepareSwap).mock.lastCall![1];
}

beforeEach(() => {
  mockDispatch.mockReset();
  mockFindTokenById.mockReset();
  jest.mocked(prepareSwap).mockReset();
});

describe("useAgentIntentSwapPreparation", () => {
  it("should prepare nothing for a send", () => {
    const { result } = renderHook(() => useAgentIntentSwapPreparation(undefined, ACCOUNT));

    expect(result.current).toBeUndefined();
  });

  it("should give the orchestration the swap's craft parameters", async () => {
    const operation = mockSwapOperation();
    jest
      .mocked(prepareSwap)
      .mockResolvedValue({ quote: {} as never, craftParameters: CRAFT_PARAMETERS });
    const { result } = renderHook(() => useAgentIntentSwapPreparation(operation, ACCOUNT));

    await expect(result.current!(NEVER_ABORTED)).resolves.toEqual(CRAFT_PARAMETERS);
    expect(prepareSwap).toHaveBeenCalledWith(operation, expect.any(Object), NEVER_ABORTED);
  });

  it("should quote the swap's provider alone for the sender's account and pass every row on", async () => {
    const initiate = jest.spyOn(swapQuotesApi.endpoints.fetchQuotes, "initiate");
    const quotes = request({ rawQuotes: [{ provider: "lifi" }], providerErrors: [{ code: "x" }] });
    mockDispatch.mockReturnValue(quotes);
    const ports = await preparedPorts();

    const rows = await ports.fetchQuoteRows(QUOTE_REQUEST, NEVER_ABORTED);

    expect(rows).toEqual([{ provider: "lifi" }, { code: "x" }]);
    expect(initiate).toHaveBeenCalledWith(
      {
        providers: ["lifi"],
        quotesInput: {
          amount: "0.5",
          sendAccountId: ACCOUNT.id,
          receiveAccountId: ACCOUNT.id,
          sendAddress: SENDER,
          receiveAddress: SENDER,
          sendCurrencyId: "ethereum",
          receiveCurrencyId: "ethereum/erc20/usd__coin",
        },
        counterValueCurrency: "USD",
      },
      { forceRefetch: true },
    );
    expect(quotes.unsubscribe).toHaveBeenCalled();
  });

  it("should abort the Swap API request when the signing is cancelled", async () => {
    const transaction = request({});
    transaction.unwrap.mockReturnValue(new Promise(() => undefined));
    mockDispatch.mockReturnValue(transaction);
    const ports = await preparedPorts();
    const controller = new AbortController();

    void ports.requestAggregatorTransaction(
      { ...QUOTE_REQUEST, amountFromUnits: 500_000_000_000_000_000n },
      controller.signal,
    );
    controller.abort();

    expect(transaction.abort).toHaveBeenCalled();
  });

  it("should not start a Swap API request once the signing was aborted", async () => {
    const ports = await preparedPorts();
    const controller = new AbortController();
    controller.abort();

    await expect(
      ports.requestAggregatorTransaction(
        { ...QUOTE_REQUEST, amountFromUnits: 500_000_000_000_000_000n },
        controller.signal,
      ),
    ).rejects.toThrow("aborted");
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it("should request the aggregator's transaction without keeping it in the store", async () => {
    const initiate = jest.spyOn(
      agentIntentSwapApi.endpoints.requestAgentIntentSwapTransaction,
      "initiate",
    );
    mockDispatch.mockReturnValue(request({}));
    const ports = await preparedPorts();

    await ports
      .requestAggregatorTransaction(
        { ...QUOTE_REQUEST, amountFromUnits: 500_000_000_000_000_000n },
        NEVER_ABORTED,
      )
      .catch(() => undefined);

    expect(initiate).toHaveBeenCalledWith(expect.objectContaining({ provider: "lifi" }), {
      track: false,
    });
  });

  it("should ask the provider's own endpoint for a native DEX transaction", async () => {
    const initiate = jest.spyOn(agentIntentSwapApi.endpoints.buildAgentIntentDexSwap, "initiate");
    mockDispatch.mockReturnValue(
      request({
        swapResponse: {
          to: "0x111111125421ca6dc452d289314280a0f8842a65",
          data: "0xabcd",
          value: 0,
          gasLimit: 195_046,
        },
      }),
    );
    const ports = await preparedPorts();

    await ports.buildDexTransaction(
      {
        ...QUOTE_REQUEST,
        provider: "oneinch",
        quote: {
          provider: "oneinch",
          providerType: "DEX",
          type: "float",
          fromAmount: "0.5",
          toAmount: "1643",
          slippage: 1,
          approvalRequired: false,
        },
      },
      NEVER_ABORTED,
    );

    expect(initiate).toHaveBeenCalledWith(expect.objectContaining({ provider: "oneinch" }), {
      track: false,
    });
  });

  it("should read a token's decimals from the asset store", async () => {
    mockFindTokenById.mockResolvedValue({ units: [{ magnitude: 6 }] });
    const ports = await preparedPorts();

    await expect(ports.tokenDecimals("ethereum/erc20/usd__coin", NEVER_ABORTED)).resolves.toBe(6);
    expect(mockFindTokenById).toHaveBeenCalledWith("ethereum/erc20/usd__coin");
  });

  it("should fail for a token the asset store does not know", async () => {
    mockFindTokenById.mockResolvedValue(undefined);
    const ports = await preparedPorts();

    await expect(ports.tokenDecimals("ethereum/erc20/unknown", NEVER_ABORTED)).rejects.toThrow(
      "ethereum/erc20/unknown",
    );
  });
});
