import type {
  Balance,
  Operation as CoreOperation,
} from "@ledgerhq/coin-module-framework/api/types";
import { UnexpectedGetBalanceError } from "@ledgerhq/coin-module-framework/errors";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { Account, Operation, StakingResources, TokenAccount } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { CurrencyRegionRestrictedError } from "../../../errors";
import { ensureA4Registered } from "../a4/client/registration";
import { genericGetAccountShape } from "../getAccountShape";

const ME = "0x1111111111111111111111111111111111111111";
const OTHER = "0x2222222222222222222222222222222222222222";
const USDT = "0x3333333333333333333333333333333333333333";
const usdtAsset = { type: "erc20", assetReference: USDT, assetOwner: ME };
const usdt = { type: "TokenCurrency", id: "ethereum/erc20/usdt", contractAddress: USDT };
const NATIVE = { type: "native" } as const;

let mockListed = false;
jest.mock("./config", () => ({
  ...jest.requireActual("./config"),
  isListedAccountModuleCurrency: () => mockListed,
}));

jest.mock("../a4/client/registration", () => ({ ensureA4Registered: jest.fn() }));
jest.mock("../a4/config", () => ({
  ...jest.requireActual("../a4/config"),
  resolveA4ChainConfig: () => ({
    read: false,
    register: true,
    environment: "prd",
    maxDcRoamRetries: 0,
  }),
}));

const mockMaxOperations = jest.fn<number | undefined, []>();
jest.mock("../operationHistoryBound", () => ({
  resolveOperationHistoryBound: () => ({ maxOperations: mockMaxOperations() }),
}));

const mockConfig = jest.fn();
jest.mock("../api/context", () => ({
  buildContext: () => ({ config: mockConfig, logger: undefined }),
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

type OperationInput = {
  hash: string;
  height: number;
  type: string;
  value: bigint;
  asset?: unknown;
  from?: string;
  to?: string;
  feesPayer?: string;
  failed?: boolean;
  details?: Record<string, unknown>;
};

function coreOperation(input: OperationInput, index = 0): CoreOperation {
  const { hash, height, type, value, asset = NATIVE, from = ME, to = OTHER } = input;
  const time = new Date(height * 1000);
  return {
    id: `${hash}-${type}-${index}`,
    type,
    value,
    asset,
    senders: [from],
    recipients: [to],
    details: input.details,
    tx: {
      hash,
      block: { height, hash: `b${height}`, time },
      fees: 5n,
      feesPayer: input.feesPayer ?? from,
      date: time,
      failed: input.failed ?? false,
    },
  } as CoreOperation;
}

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

type Shape = Partial<Account> & { stakingResources?: StakingResources };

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

function rowWithoutFee(op: Operation): Record<string, unknown> {
  return {
    id: op.id,
    type: op.type,
    value: op.value.toFixed(),
    senders: op.senders,
    recipients: op.recipients,
    height: op.blockHeight,
    failed: op.hasFailed,
    subOperations: (op.subOperations ?? []).map(rowWithoutFee),
    internalOperations: (op.internalOperations ?? []).map(rowWithoutFee),
  };
}

function accountOf(shape: Shape): Record<string, unknown> {
  const subAccounts = (shape.subAccounts ?? []) as TokenAccount[];
  return {
    id: shape.id,
    balance: shape.balance?.toFixed(),
    spendable: shape.spendableBalance?.toFixed(),
    height: shape.blockHeight,
    stakingResources: shape.stakingResources,
    operations: shape.operations?.map(rowWithoutFee),
    subAccounts: subAccounts.map(sub => ({
      id: sub.id,
      balance: sub.balance.toFixed(),
      operations: sub.operations.map(rowWithoutFee),
    })),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockListed = true;
  mockMaxOperations.mockReturnValue(undefined);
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

describe("a listed currency and an unlisted one give the same account", () => {
  const cases: [string, { balances?: Balance[]; operations: CoreOperation[] }][] = [
    ["no operation", { operations: [] }],
    ["a native send and a native receive", { operations: [received, sent] }],
    ["a native send to itself", { operations: nativeSelfSend }],
    [
      "a failed native send",
      {
        operations: [
          coreOperation({ hash: "0xf", height: 9, type: "OUT", value: 0n, failed: true }),
        ],
      },
    ],
    [
      "a failed incoming transfer",
      {
        operations: [
          coreOperation({
            hash: "0xfin",
            height: 9,
            type: "IN",
            value: 4n,
            from: OTHER,
            to: ME,
            failed: true,
          }),
        ],
      },
    ],
    ["a token receive", { balances: [native(1000n), token(40n)], operations: [tokenReceived] }],
    [
      "a token send",
      {
        balances: [native(1000n), token(40n)],
        operations: tokenSend,
      },
    ],
    [
      "an internal receive",
      {
        operations: [
          coreOperation({
            hash: "0xinternal",
            height: 15,
            type: "IN",
            value: 6n,
            from: OTHER,
            to: ME,
            details: { internal: true },
          }),
        ],
      },
    ],
  ];

  it.each(cases)("with %s", async (_, { balances = [native(1000n)], operations }) => {
    Object.assign(mockChain, { balances, operations });

    mockListed = false;
    const unlisted = await sync();
    mockListed = true;
    const listed = await sync();

    expect(unlisted).not.toHaveProperty("accountModule");
    expect(listed).toHaveProperty("accountModule");
    expect(accountOf(listed)).toEqual(accountOf(unlisted));
  });

  it("with a stake", async () => {
    mockBridgeApi.stakingSupported = true;
    const stake = {
      uid: "stake",
      address: ME,
      delegate: "validator",
      state: "active",
      asset: NATIVE,
      amount: 30n,
      actions: [],
      details: { shares: 12n },
    };
    mockChain.balances = [native(1000n), { ...native(30n), stake } as Balance];
    mockChain.stakes = [stake];

    mockListed = false;
    const unlisted = await sync();
    mockListed = true;
    const listed = await sync();

    expect(unlisted.stakingResources?.delegations).toHaveLength(1);
    expect(accountOf(listed)).toEqual(accountOf(unlisted));
  });

  it("with a token swept between two syncs", async () => {
    const syncTwice = async () => {
      Object.assign(mockChain, {
        balances: [native(1000n), token(40n)],
        operations: [tokenReceived],
      });
      const first = await sync();
      const sweep = { hash: "0xsweep", height: 20, value: 40n, asset: usdtAsset };
      Object.assign(mockChain, {
        balances: [native(1000n)],
        operations: [coreOperation({ ...sweep, type: "OUT" }), tokenReceived],
      });
      return sync(first);
    };

    mockListed = false;
    const unlisted = await syncTwice();
    mockListed = true;
    const listed = await syncTwice();

    expect(listed.subAccounts?.[0].balance.toFixed()).toBe("0");
    expect(listed.subAccounts?.[0].operations).toHaveLength(2);
    expect(accountOf(listed).subAccounts).toEqual(accountOf(unlisted).subAccounts);
  });

  it("with a bounded history", async () => {
    mockMaxOperations.mockReturnValue(1);
    mockChain.operations = [received, sent];

    mockListed = false;
    const unlisted = await sync();
    mockListed = true;
    const listed = await sync();

    expect(hashesOf(listed.operations)).toEqual(["0xreceived"]);
    expect(accountOf(listed)).toEqual(accountOf(unlisted));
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

  it("does not register with A4", async () => {
    await sync();
    expect(ensureA4Registered).not.toHaveBeenCalled();
    mockListed = false;
    await sync();
    expect(ensureA4Registered).toHaveBeenCalled();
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
