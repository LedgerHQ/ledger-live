import type {
  Balance,
  Operation as CoreOperation,
} from "@ledgerhq/coin-module-framework/api/types";
import { UnexpectedGetBalanceError } from "@ledgerhq/coin-module-framework/errors";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { Account, Operation } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { CurrencyRegionRestrictedError } from "../../../errors";
import { fetchA4Operations } from "../a4/client/operations";
import { ensureA4Registered } from "../a4/client/registration";
import { genericGetAccountShape } from "../getAccountShape";
import { ME, NATIVE, OTHER, USDT, coreOperation } from "./storage.fixtures";

const usdtAsset = { type: "erc20", assetReference: USDT, assetOwner: ME };
const usdt = { type: "TokenCurrency", id: "ethereum/erc20/usdt", contractAddress: USDT };

let mockListed = false;
jest.mock("./config", () => ({
  ...jest.requireActual("./config"),
  isListedAccountModuleCurrency: () => mockListed,
}));

jest.mock("../a4/client/registration", () => ({ ensureA4Registered: jest.fn() }));
jest.mock("../a4/client/operations", () => ({
  fetchA4Operations: jest.fn(async () => ({ operations: [], bounded: false })),
}));
let mockReadA4 = false;
jest.mock("../a4/config", () => ({
  ...jest.requireActual("../a4/config"),
  resolveA4ChainConfig: () => ({
    read: mockReadA4,
    register: true,
    environment: "prd",
    maxDcRoamRetries: 0,
  }),
}));

jest.mock("../operationHistoryBound", () => ({
  resolveOperationHistoryBound: () => ({}),
}));

const mockConfig = jest.fn();
jest.mock("../api/context", () => ({
  buildContext: () => ({ config: mockConfig, logger: () => {} }),
}));

const mockChain = {
  height: 100,
  balances: [] as Balance[],
  stakes: [] as unknown[],
  operations: [] as CoreOperation[],
  balanceError: undefined as Error | undefined,
};
const mockListOperations = jest.fn();
const mockCoinModule = {
  lastBlock: async () => ({
    height: mockChain.height,
    hash: `b${mockChain.height}`,
    time: new Date(0),
  }),
  getBalance: async () => {
    if (mockChain.balanceError) throw mockChain.balanceError;
    return mockChain.balances;
  },
  getStakes: async () => ({ items: mockChain.stakes }),
  getValidators: async () => ({ items: [] }),
  getNextSequence: async () => 0n,
  listOperations: async (_: unknown, _address: string, options: { minHeight?: number }) => {
    mockListOperations(options);
    const from = options.minHeight ?? 0;
    return { items: mockChain.operations.filter(op => op.tx.block.height >= from) };
  },
};
jest.mock("../api", () => ({ getCoinModuleApi: async () => mockCoinModule }));

const mockBridgeApi: Record<string, unknown> = {};
jest.mock("../bridge", () => ({ getBridgeApi: async () => mockBridgeApi }));

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "tokens",
} as never);

const native = (value: bigint): Balance => ({ value, asset: NATIVE });
const token = (value: bigint): Balance => ({ value, asset: usdtAsset }) as Balance;

const sent = coreOperation({ hash: "0xsent", height: 10, type: "OUT", value: 7n });
const received = coreOperation({
  hash: "0xreceived",
  height: 11,
  type: "IN",
  value: 9n,
  from: OTHER,
  to: ME,
});
const tokenReceived = coreOperation({
  hash: "0xtokenin",
  height: 12,
  type: "IN",
  value: 40n,
  asset: usdtAsset,
  from: OTHER,
  to: ME,
});

type Shape = Partial<Account>;

async function sync(initialAccount?: Shape): Promise<Shape> {
  return genericGetAccountShape("evm", "local")(
    {
      address: ME,
      currency: getCryptoCurrencyById("ethereum"),
      derivationMode: "",
      derivationPath: "44'/60'/0'/0/0",
      index: 0,
      initialAccount: initialAccount && {
        pendingOperations: [],
        subAccounts: [],
        ...initialAccount,
      },
    } as never,
    { paginationConfig: {}, blacklistedTokenIds: [] },
  );
}

const hashesOf = (operations: Operation[] | undefined) => (operations ?? []).map(op => op.hash);

const selfSend = { hash: "0xself", height: 13, value: 3n, from: ME, to: ME };
const nativeSelfSend = [
  coreOperation({ ...selfSend, type: "OUT" }),
  coreOperation({ ...selfSend, type: "IN" }, 1),
];
const tokenSend = [
  coreOperation({ hash: "0xtokenout", height: 14, type: "FEES", value: 0n, to: USDT }),
  coreOperation({ hash: "0xtokenout", height: 14, type: "OUT", value: 2n, asset: usdtAsset }, 1),
];

const realFetch = globalThis.fetch;
afterAll(() => {
  globalThis.fetch = realFetch;
});

beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = jest.fn().mockRejectedValue(new Error("no network"));
  mockListed = true;
  mockReadA4 = false;
  mockConfig.mockResolvedValue({});
  Object.assign(mockChain, {
    height: 100,
    balances: [native(1000n)],
    stakes: [],
    operations: [],
    balanceError: undefined,
  });
  for (const key of Object.keys(mockBridgeApi)) delete mockBridgeApi[key];
  Object.assign(mockBridgeApi, {
    getTokenFromAsset: async (asset: { assetReference?: string }) =>
      asset.assetReference === USDT ? usdt : undefined,
    getAssetFromToken: () => usdtAsset,
  });
});

describe("a listed currency", () => {
  it.each([
    ["a send", [sent], { OUT: "5" }],
    ["a receive another account paid", [received], { IN: "0" }],
    ["a send to itself", nativeSelfSend, { OUT: "5", IN: "0" }],
  ])("carries the fee on the one row that charges it, for %s", async (_, operations, fees) => {
    mockChain.operations = operations;
    const synced = await sync();
    const feeByType = Object.fromEntries(
      (synced.operations ?? []).map(op => [op.type, op.fee.toFixed()]),
    );
    expect(feeByType).toEqual(fees);
  });

  it("carries the fee of a token send on its parent row, not on the token row", async () => {
    Object.assign(mockChain, { balances: [native(1000n), token(40n)], operations: tokenSend });
    const { operations, subAccounts } = await sync();
    expect(operations?.map(op => [op.type, op.fee.toFixed()])).toEqual([["FEES", "5"]]);
    expect(subAccounts?.[0].operations.map(op => op.fee.toFixed())).toEqual(["0"]);
  });

  it("adds the new operations to the stored ones, and keeps the stored rows", async () => {
    mockChain.operations = [sent];
    const first = await sync();
    mockChain.operations = [received, sent];

    const second = await sync(first);

    expect(hashesOf(second.operations)).toEqual(["0xreceived", "0xsent"]);
    expect(second.operations?.[1]).toBe(first.operations?.[0]);
  });

  it("drops a reorged operation from the account and its token account", async () => {
    Object.assign(mockChain, {
      height: 13,
      balances: [native(1000n), token(40n)],
      operations: [tokenReceived, sent],
    });
    const first = await sync();
    expect(hashesOf(first.subAccounts?.[0].operations)).toEqual(["0xtokenin"]);

    mockChain.operations = [sent];
    const second = await sync(first);

    expect(hashesOf(second.operations)).toEqual(["0xsent"]);
    expect(second.subAccounts?.[0].operations).toEqual([]);
  });

  it("replaces the rows another path stored", async () => {
    mockListed = false;
    mockChain.operations = [received, sent];
    const unlisted = await sync();
    mockListed = true;
    mockChain.operations = [sent];

    const listed = await sync(unlisted);

    expect(mockListOperations).toHaveBeenLastCalledWith(expect.objectContaining({ minHeight: 0 }));
    expect(hashesOf(listed.operations)).toEqual(["0xsent"]);
  });

  it("reads the whole history again when the state is gone", async () => {
    mockChain.operations = [received, sent];
    const { accountModule: _state, ...restarted } = await sync();

    const second = await sync(restarted);

    expect(mockListOperations).toHaveBeenLastCalledWith(expect.objectContaining({ minHeight: 0 }));
    expect(hashesOf(second.operations)).toEqual(["0xreceived", "0xsent"]);
  });

  it.each([
    ["registerOnly", false],
    ["enabled", true],
  ])("never calls the current A4 client in %s, unlike an unlisted one", async (_, readA4) => {
    mockReadA4 = readA4;
    await sync();
    expect(ensureA4Registered).not.toHaveBeenCalled();
    expect(fetchA4Operations).not.toHaveBeenCalled();
    mockListed = false;
    await sync();
    expect(ensureA4Registered).toHaveBeenCalled();
    expect(fetchA4Operations).toHaveBeenCalledTimes(readA4 ? 1 : 0);
  });
});

describe("a failed read of a listed currency", () => {
  it("rejects with the balance error of the coin module path", async () => {
    mockChain.balanceError = new Error("node down");
    await expect(sync()).rejects.toMatchObject({
      name: UnexpectedGetBalanceError.name,
      cause: mockChain.balanceError,
    });
  });

  it("rejects with the region restriction of the coin module path", async () => {
    mockConfig.mockResolvedValue({ checkRegionRestriction: true });
    mockChain.balanceError = Object.assign(new Error("blocked"), { status: 405 });
    await expect(sync()).rejects.toBeInstanceOf(CurrencyRegionRestrictedError);
  });

  it("rejects with the error of the operations read, the stored account unchanged", async () => {
    mockChain.operations = [sent];
    const first = await sync();
    const before = JSON.stringify(first);
    mockListOperations.mockImplementation(() => {
      throw new Error("explorer down");
    });

    await expect(sync(first)).rejects.toThrow("explorer down");

    expect(JSON.stringify(first)).toBe(before);
    mockListOperations.mockReset();
  });
});
