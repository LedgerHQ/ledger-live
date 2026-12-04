import axios from "axios";
import { setupServer } from "msw/node";
import { createLedgerNodeApi } from "@ledgerhq/coin-evm/lib/network/node/ledger";
import explorer from "@ledgerhq/coin-evm/lib/network/explorer/ledger";
import { routeThroughFetch } from "./fetchRouting";
import smokeHandlers, { fetchRoutedPrefixes } from "./smokeHandlers";

const FUNDED = "0x30Fb429E206729962c548b9a8d7E79095cC7E0E2";
const UNKNOWN = "0x2222222222222222222222222222222222222222";
const USDT = "0xdAC17F958D2ee523a2206206994597C13D831ec7";

const nodeApi = createLedgerNodeApi(
  {
    type: "ledger",
    explorerUri: "https://explorers.api.live.ledger.com",
    explorerId: "eth",
    chainId: 1,
    retries: 0,
  } as never,
  () => undefined,
);

const server = setupServer(...smokeHandlers);
const originalAdapter = axios.defaults.adapter;

beforeAll(() => {
  jest.useRealTimers();
  server.listen({ onUnhandledRequest: "error" });
  routeThroughFetch(fetchRoutedPrefixes);
});
afterAll(() => {
  axios.defaults.adapter = originalAdapter;
  server.close();
});

describe("eth explorer mock, read by the coin-evm ledger node api", () => {
  it("gives the funded account ether, a nonce and a USDT balance", async () => {
    expect((await nodeApi.getCoinBalance(FUNDED)).toFixed()).toBe("1000000000000000000");
    expect(await nodeApi.getTransactionCount(FUNDED)).toBe(7);
    expect((await nodeApi.getTokenBalance(FUNDED, USDT)).toFixed()).toBe("100000000");
  });

  it("gives an unknown account nothing", async () => {
    expect((await nodeApi.getCoinBalance(UNKNOWN)).toFixed()).toBe("0");
    expect(await nodeApi.getTransactionCount(UNKNOWN)).toBe(0);
    expect((await nodeApi.getTokenBalance(UNKNOWN, USDT)).toFixed()).toBe("0");
  });

  it("estimates 21000 gas for a plain transfer and more for a contract call", async () => {
    const plain = { recipient: UNKNOWN, amount: 1n, data: undefined } as never;
    const contract = { recipient: USDT, amount: 0n, data: Buffer.from("a9059cbb", "hex") } as never;

    expect((await nodeApi.getGasEstimation(FUNDED, plain)).toFixed()).toBe("21000");
    expect((await nodeApi.getGasEstimation(FUNDED, contract)).toFixed()).toBe("65000");
  });

  it("answers the current block and a block by height", async () => {
    const current = await nodeApi.getBlockByHeight("latest");
    const byHeight = await nodeApi.getBlockByHeight(current.height - 1);

    expect(current.height).toBeGreaterThan(0);
    expect(byHeight.height).toBe(current.height - 1);
  });

  it("answers the gas barometer", async () => {
    const fees = await nodeApi.getFeeData(
      { gasTracker: { type: "ledger", compatibility: { eip1559: true } } } as never,
      { type: 2, feesStrategy: "medium" } as never,
    );

    expect(fees.maxPriorityFeePerGas?.toFixed()).toBe("20000000000");
  });
});

describe("eth explorer mock, read by the coin-evm ledger explorer", () => {
  const currency = {
    name: "Ethereum",
    explorer: { type: "ledger", explorerId: "eth" },
    ledgerExplorerUri: "https://explorers.api.live.ledger.com",
    chainId: 1,
  } as never;

  it("lists the ether transfer and the USDT transfer of the funded account", async () => {
    const result = await explorer.getOperations(
      currency,
      () => undefined,
      FUNDED,
      0,
      undefined,
      undefined,
      undefined,
      undefined,
    );

    expect(result.lastCoinOperations).toHaveLength(2);
    expect(result.lastTokenOperations).toHaveLength(1);
  });

  it("lists nothing for an unknown account", async () => {
    const result = await explorer.getOperations(
      currency,
      () => undefined,
      UNKNOWN,
      0,
      undefined,
      undefined,
      undefined,
      undefined,
    );

    expect(result.lastCoinOperations).toHaveLength(0);
    expect(result.lastTokenOperations).toHaveLength(0);
  });
});

describe("a4 mock", () => {
  it("reports every account as registered and in sync", async () => {
    const response = await axios.get(
      "https://explorers.api.live.ledger.com/a4/ethereum/v2/account/some-account-id",
      { headers: { "A4-If-Account-Version": "anything" } },
    );

    expect(response.status).toBe(200);
    expect(response.data).toMatchObject({ id: "some-account-id", status: "Synchronized" });
  });
});
