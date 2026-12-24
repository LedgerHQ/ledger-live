import BigNumber from "bignumber.js";
import { firstValueFrom } from "rxjs";
import type { HoldingsCoinModuleApi } from "@ledgerhq/account-module-holdings";
import { makeAssignFromAccountRaw, assignToAccountRaw } from "@ledgerhq/coin-bitcoin/serialization";
import type {
  Balance,
  Operation as CoreOperation,
} from "@ledgerhq/coin-module-framework/api/types";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { clearAccount } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { emptyHistoryCache } from "@ledgerhq/ledger-wallet-framework/account/index";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  fromAccountRaw,
  toAccountRaw,
  type FromFamiliyRaw,
  type ToFamiliyRaw,
} from "@ledgerhq/ledger-wallet-framework/serialization/account";
import type { Account, AccountRaw, Operation } from "@ledgerhq/types-live";
import { registerCoinModules, resetCoinModulesForTests } from "../../../coin-modules/registry";
import { adaptOperations as algorand } from "../../../families/algorand/bridge/api";
import { adaptOperations as hedera } from "../../../families/hedera/bridge/api";
import { adaptOperations as polkadot } from "../../../families/polkadot/bridge/api";
import { adaptOperations as stacks } from "../../../families/stacks/bridge/api";
import { adaptOperations as xrp } from "../../../families/xrp/bridge/api";
import { getCoinFrameworkAccountBridge } from "../accountBridge";
import { getAccountRawAssignHooks } from "../accountRawAssign";
import { moduleHistoryOf } from "./legacyHistory";

const ME = "0x1111111111111111111111111111111111111111";
const OTHER = "0x2222222222222222222222222222222222222222";
const USDT = "0x3333333333333333333333333333333333333333";
const XPUB =
  "xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz";
const NATIVE = { type: "native" } as const;
const usdtAsset = { type: "erc20", assetReference: USDT, assetOwner: ME };
const usdt = {
  type: "TokenCurrency",
  id: "ethereum/erc20/usdt",
  contractAddress: USDT,
  parentCurrencyId: "ethereum",
  tokenType: "erc20",
  units: [{ name: "USDT", code: "USDT", magnitude: 6 }],
};

let mockListed = true;
jest.mock("./config", () => ({
  ...jest.requireActual("./config"),
  isListedAccountModuleCurrency: () => mockListed,
}));
jest.mock("../a4/client/registration", () => ({ ensureA4Registered: jest.fn() }));
jest.mock("../a4/config", () => ({
  ...jest.requireActual("../a4/config"),
  resolveA4ChainConfig: () => ({ read: false, register: false }),
}));
const mockMaxOperations = jest.fn<number | undefined, []>();
jest.mock("../operationHistoryBound", () => ({
  resolveOperationHistoryBound: () => ({ maxOperations: mockMaxOperations() }),
}));
jest.mock("../api/context", () => ({ buildContext: () => ({ config: async () => ({}) }) }));
jest.mock("../signer", () => ({ getSigner: async () => ({}) }));

type Party = { address: string; value: bigint; holdingId?: string };

function concerns({ tx, senders, recipients }: CoreOperation, address: string): boolean {
  const { inputs = [], outputs = [] } =
    (tx as { holdings?: { inputs: Party[]; outputs: Party[] } }).holdings ?? {};
  const parties = [...inputs, ...outputs].map(party => party.address);
  return [...senders, ...recipients, ...parties].includes(address);
}

const PAGE = 10;
const chain = {
  height: 1_000,
  balances: [] as Balance[],
  operations: [] as CoreOperation[],
};
const listOperations = jest.fn(
  async (_: unknown, address: string, options: { minHeight?: number; cursor?: string }) => {
    const items = chain.operations.filter(
      op => op.tx.block.height >= (options.minHeight ?? 0) && concerns(op, address),
    );
    const start = Number(options.cursor ?? 0);
    const next = start + PAGE < items.length ? String(start + PAGE) : undefined;
    return { items: items.slice(start, start + PAGE), next };
  },
);
const blockAt = (height: number) => ({ height, hash: `b${height}`, time: new Date(height * 1000) });
const mockCoinModule = {
  lastBlock: async () => blockAt(chain.height),
  getBlockInfo: async (_: unknown, height: number) => blockAt(height),
  getBalance: async () => chain.balances,
  getStakes: async () => ({ items: [] }),
  getNextSequence: async () => 0n,
  deriveAddress: async (_: unknown, request: { chain: number; index: number }) =>
    `addr-${request.chain}-${request.index}`,
  listOperations,
  listPendingOperations: async () => [],
  getOperation: async () => {
    throw Object.assign(new Error("unknown"), { name: "TransactionNotFoundError" });
  },
};
jest.mock("../api", () => ({ getCoinModuleApi: async () => mockCoinModule }));

const mockBridgeApi: Record<string, unknown> = {};
jest.mock("../bridge", () => ({ getBridgeApi: async () => mockBridgeApi }));

let knownTokens: unknown[] = [usdt];
setCryptoAssetsStore({
  findTokenById: async (id: string) => knownTokens.find(token => (token as typeof usdt).id === id),
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "tokens",
} as never);

type Transfer = { hash: string; height: number; type?: string; value?: bigint; asset?: unknown };

function transfer({ hash, height, type = "IN", value = 1n, asset = NATIVE }: Transfer) {
  const outgoing = type !== "IN";
  const from = outgoing ? ME : OTHER;
  return {
    id: `${hash}-${type}-${JSON.stringify(asset).length}`,
    type,
    value,
    asset,
    senders: [from],
    recipients: [outgoing ? OTHER : ME],
    details: outgoing ? { sequence: BigInt(height) } : undefined,
    tx: {
      hash,
      block: blockAt(height),
      fees: 5n,
      feesPayer: from,
      date: new Date(height * 1000),
      failed: false,
    },
  } as unknown as CoreOperation;
}

function utxoTransaction(hash: string, height: number, inputs: Party[], outputs: Party[]) {
  return {
    id: hash,
    type: "NONE",
    senders: [],
    recipients: [],
    value: 0n,
    asset: NATIVE,
    tx: {
      hash,
      fees: 10n,
      date: new Date(height * 1000),
      failed: false,
      block: blockAt(height),
      holdings: {
        inputs,
        outputs: outputs.map((output, index) => ({ ...output, holdingId: `${hash}:${index}` })),
      },
    },
  } as unknown as CoreOperation;
}

const utxoReceive = (hash: string, height: number) =>
  utxoTransaction(
    hash,
    height,
    [{ address: OTHER, value: 1_010n, holdingId: `funding-${hash}:0` }],
    [{ address: "addr-0-0", value: 1_000n }],
  );

type Case = {
  network: string;
  key: string;
  overrides: Partial<Account>;
  operationAt: (hash: string, height: number) => CoreOperation;
};

const singleAddress: Case = {
  network: "evm",
  key: ME,
  overrides: {
    id: `js:2:ethereum:${ME}:`,
    currency: getCryptoCurrencyById("ethereum"),
    freshAddress: ME,
    freshAddressPath: "44'/60'/0'/0/0",
  },
  operationAt: (hash, height) => transfer({ hash, height }),
};
const utxo: Case = {
  network: "bitcoin",
  key: XPUB,
  overrides: {
    id: `js:2:bitcoin:${XPUB}:native_segwit`,
    currency: getCryptoCurrencyById("bitcoin"),
    derivationMode: "native_segwit",
    xpub: XPUB,
    freshAddress: "addr-0-0",
    freshAddressPath: "84'/0'/0'/0/0",
  },
  operationAt: utxoReceive,
};
const cases: [string, Case][] = [
  ["a single address", singleAddress],
  ["an extended public key", utxo],
];

function newAccount({ overrides }: Case): Account {
  return {
    type: "Account",
    derivationMode: "",
    index: 0,
    seedIdentifier: "seed",
    used: true,
    balance: new BigNumber(0),
    spendableBalance: new BigNumber(0),
    creationDate: new Date(0),
    lastSyncDate: new Date(0),
    blockHeight: 0,
    operationsCount: 0,
    operations: [],
    pendingOperations: [],
    subAccounts: [],
    swapHistory: [],
    balanceHistoryCache: emptyHistoryCache,
    ...overrides,
  } as Account;
}

async function sync({ network }: Case, account: Account): Promise<Account> {
  listOperations.mockClear();
  const bridge = await getCoinFrameworkAccountBridge(network, "local");
  const update = await firstValueFrom(bridge.sync(account, { paginationConfig: {} }));
  return update(account);
}

type Hooks = FromFamiliyRaw & ToFamiliyRaw;

const save = (account: Account, hooks: Hooks): AccountRaw =>
  JSON.parse(JSON.stringify(toAccountRaw(account, hooks)));

async function restart({ network }: Case, account: Account): Promise<Account> {
  const hooks = (await getAccountRawAssignHooks(network)) as Hooks;
  return fromAccountRaw(save(account, hooks), hooks);
}

const requestsOfUsedAddress = () =>
  listOperations.mock.calls.filter(([, address]) => [ME, "addr-0-0"].includes(address));
const lowestHeightRead = () =>
  Math.min(...requestsOfUsedAddress().map(([, , { minHeight }]) => minHeight ?? 0));
const readWholeHistory = () => lowestHeightRead() === 0;

const rowsOf = ({ operations }: Account) =>
  operations.map(({ id, type, value, fee, blockHeight }) => [
    id,
    type,
    value.toFixed(),
    fee.toFixed(),
    blockHeight,
  ]);
const hashesOf = ({ operations }: Account) => operations.map(({ hash }) => hash);

const history = ({ operationAt }: Case, count: number) =>
  Array.from({ length: count }, (_, i) => operationAt(`tx${count - i}`, 1_000 - i));

beforeEach(() => {
  mockListed = true;
  knownTokens = [usdt];
  mockMaxOperations.mockReturnValue(undefined);
  Object.assign(chain, {
    height: 1_000,
    balances: [{ value: 1_000n, asset: NATIVE }],
    operations: [],
  });
  for (const key of Object.keys(mockBridgeApi)) delete mockBridgeApi[key];
  Object.assign(mockBridgeApi, {
    getTokenFromAsset: async (asset: { assetReference?: string }) =>
      asset.assetReference === USDT ? usdt : undefined,
    getAssetFromToken: () => usdtAsset,
  });
  resetCoinModulesForTests();
  registerCoinModules([
    {
      family: "bitcoin",
      supportedCoins: [],
      loadUtxoCoinModule: async () => mockCoinModule as unknown as HoldingsCoinModuleApi,
    } as never,
  ]);
});
afterAll(() => resetCoinModulesForTests());

describe.each(cases)("an account keyed on %s, saved then loaded", (_, account) => {
  it("resumes from the synced height, with the same rows and balance", async () => {
    chain.operations = history(account, 35);
    const first = await sync(account, newAccount(account));
    const requestsOfFirstSync = requestsOfUsedAddress().length;
    const loaded = await restart(account, first);
    chain.height = 1_001;

    const second = await sync(account, loaded);

    expect(loaded.accountModule).toEqual(first.accountModule);
    expect(lowestHeightRead()).toBe(994);
    expect(requestsOfFirstSync).toBe(4);
    expect(requestsOfUsedAddress()).toHaveLength(1);
    expect(rowsOf(first)).toHaveLength(35);
    expect(rowsOf(second)).toEqual(rowsOf(first));
    expect(second.balance).toEqual(first.balance);
    expect(second.blockHeight).toBe(1_001);
  });

  it("adds the operations made while the app was closed", async () => {
    chain.operations = [account.operationAt("old", 10)];
    const loaded = await restart(account, await sync(account, newAccount(account)));
    chain.operations = [account.operationAt("new", 1_001), ...chain.operations];
    chain.height = 1_002;

    const second = await sync(account, loaded);

    expect(readWholeHistory()).toBe(false);
    expect(hashesOf(second)).toEqual(["new", "old"]);
  });

  it("gets its whole history back after a cache clear", async () => {
    chain.operations = history(account, 3);
    const first = await sync(account, newAccount(account));
    const cleared = await restart(account, clearAccount(first));

    const second = await sync(account, cleared);

    expect(cleared.accountModule).toBeUndefined();
    expect(readWholeHistory()).toBe(true);
    expect(rowsOf(second)).toEqual(rowsOf(first));
  });

  it("starts over on a state of an unknown version", async () => {
    chain.operations = history(account, 3);
    const first = await sync(account, newAccount(account));
    const accountModule = { state: { version: 99, data: { later: true } } };
    const loaded = await restart(account, { ...first, accountModule });

    const second = await sync(account, loaded);

    expect(readWholeHistory()).toBe(true);
    expect(rowsOf(second)).toEqual(rowsOf(first));
    expect(second.accountModule?.state?.version).toBe(first.accountModule?.state?.version);
  });

  it("does not read again the old operations the app drops when it saves", async () => {
    chain.operations = history(account, 510);
    const first = await sync(account, newAccount(account));
    const loaded = await restart(account, { ...first, operations: first.operations.slice(0, 500) });

    const second = await sync(account, loaded);

    expect(first.operations).toHaveLength(510);
    expect(readWholeHistory()).toBe(false);
    expect(rowsOf(second)).toEqual(rowsOf(first).slice(0, 500));
  });

  it("reads its whole history again when another path added an operation", async () => {
    chain.operations = history(account, 3);
    const first = await sync(account, newAccount(account));
    const addedElsewhere = {
      ...first.operations[0],
      id: `${first.id}-elsewhere-IN`,
      hash: "elsewhere",
      blockHeight: 1_001,
      extra: {},
    };
    const operations = [addedElsewhere, ...first.operations];
    const loaded = await restart(account, { ...first, operations, operationsCount: 4 });
    chain.operations = [account.operationAt("elsewhere", 1_001), ...chain.operations];
    chain.height = 1_002;

    const second = await sync(account, loaded);

    expect(readWholeHistory()).toBe(true);
    expect(hashesOf(second)).toEqual(["elsewhere", "tx3", "tx2", "tx1"]);
  });

  it("keeps the rows of a transaction together within the history limit", async () => {
    mockMaxOperations.mockReturnValue(2);
    chain.operations = history(account, 4);
    const loaded = await restart(account, await sync(account, newAccount(account)));

    const second = await sync(account, loaded);

    expect(readWholeHistory()).toBe(false);
    expect(hashesOf(second)).toEqual(["tx4", "tx3"]);
  });
});

describe("an account keyed on a single address", () => {
  const tokenTransfers = [
    transfer({ hash: "swap", height: 999, type: "FEES", value: 0n }),
    transfer({ hash: "swap", height: 999, type: "OUT", value: 2n, asset: usdtAsset }),
    transfer({ hash: "first", height: 990, value: 3n, asset: usdtAsset }),
  ];
  const withToken = [
    { value: 1_000n, asset: NATIVE },
    { value: 40n, asset: usdtAsset },
  ] as Balance[];

  it("keeps the operations of its token accounts", async () => {
    Object.assign(chain, { balances: withToken, operations: tokenTransfers });
    const first = await sync(singleAddress, newAccount(singleAddress));

    const second = await sync(singleAddress, await restart(singleAddress, first));

    const tokenRows = ({ subAccounts }: Account) =>
      subAccounts?.map(({ id, balance, operations }) => [
        id,
        balance.toFixed(),
        operations.map(op => op.id),
      ]);
    expect(readWholeHistory()).toBe(false);
    expect(first.subAccounts?.[0].operations).toHaveLength(2);
    expect(tokenRows(second)).toEqual(tokenRows(first));
    expect(rowsOf(second)).toEqual(rowsOf(first));
  });

  it("gets its whole history back when a token was not found at load", async () => {
    Object.assign(chain, { balances: withToken, operations: tokenTransfers });
    const first = await sync(singleAddress, newAccount(singleAddress));
    knownTokens = [];
    const loaded = await restart(singleAddress, first);
    knownTokens = [usdt];

    const second = await sync(singleAddress, loaded);

    expect(loaded.operations).toEqual([]);
    expect(readWholeHistory()).toBe(true);
    expect(rowsOf(second)).toEqual(rowsOf(first));
    expect(second.subAccounts?.[0].operations).toHaveLength(2);
  });

  it.each([
    ["without a new operation", false],
    ["with a new operation in between", true],
  ])("leaves the list and comes back, %s", async (_, hasNew) => {
    chain.operations = history(singleAddress, 3);
    const listed = await sync(singleAddress, newAccount(singleAddress));
    mockListed = false;
    if (hasNew) chain.operations = [transfer({ hash: "new", height: 1_001 }), ...chain.operations];
    chain.height = 1_002;
    const unlisted = await sync(singleAddress, await restart(singleAddress, listed));
    mockListed = true;

    const back = await sync(singleAddress, await restart(singleAddress, unlisted));

    expect(readWholeHistory()).toBe(hasNew);
    expect(hashesOf(back)).toEqual([...(hasNew ? ["new"] : []), "tx3", "tx2", "tx1"]);
    expect(rowsOf(back).map(([id]) => id)).toEqual(rowsOf(unlisted).map(([id]) => id));
  });

  it.each(Object.entries({ algorand, hedera, polkadot, stacks, xrp }))(
    "resumes with the operation adapter of %s",
    async (_, adaptOperations) => {
      mockBridgeApi.adaptOperations = adaptOperations;
      Object.assign(chain, {
        balances: withToken,
        operations: [
          transfer({ hash: "last", height: 1_000, type: "OUT", value: 4n, asset: usdtAsset }),
          ...tokenTransfers,
        ],
      });
      const first = await sync(singleAddress, newAccount(singleAddress));

      const second = await sync(singleAddress, await restart(singleAddress, first));

      expect(hashesOf(first)[0]).toBe("last");
      expect(readWholeHistory()).toBe(false);
      expect(rowsOf(second)).toEqual(rowsOf(first));
    },
  );

  it("keeps a pending send and its sequence number", async () => {
    chain.operations = [transfer({ hash: "sent", height: 999, type: "OUT" })];
    const first = await sync(singleAddress, newAccount(singleAddress));
    const pending = pendingSend(first, {
      transactionSequenceNumber: new BigNumber(1_000),
      extra: { accountModule: { c: "#-OUT", p: 1, s: "1000" } },
    });
    const loaded = await restart(singleAddress, { ...first, pendingOperations: [pending] });

    const second = await sync(singleAddress, loaded);

    expect(second.pendingOperations.map(({ hash }) => hash)).toEqual(["pending"]);
    expect(moduleHistoryOf(second, ME).find(op => op.hash === "pending")).toMatchObject({
      optimistic: true,
      feesPayer: ME,
      details: { sequence: "1000" },
    });
  });
});

function pendingSend(account: Account, overrides: Partial<Operation>): Operation {
  return {
    id: `${account.id}-pending-OUT`,
    hash: "pending",
    type: "OUT",
    accountId: account.id,
    value: new BigNumber(310),
    fee: new BigNumber(10),
    senders: [],
    recipients: [OTHER],
    blockHash: null,
    blockHeight: null,
    date: new Date(),
    extra: {},
    ...overrides,
  } as Operation;
}

describe("an account keyed on an extended public key", () => {
  it("resumes after a load through the legacy bridge", async () => {
    chain.operations = history(utxo, 3);
    const first = await sync(utxo, newAccount(utxo));
    const legacy = {
      assignToAccountRaw,
      assignFromAccountRaw: makeAssignFromAccountRaw(jest.fn() as never),
    } as Hooks;

    const second = await sync(utxo, await fromAccountRaw(save(first, legacy), legacy));

    expect(readWholeHistory()).toBe(false);
    expect(rowsOf(second)).toEqual(rowsOf(first));
  });

  it("keeps a pending send with its inputs and change address, until it is replaced", async () => {
    chain.operations = [utxoReceive("received", 990)];
    const first = await sync(utxo, newAccount(utxo));
    const pending = pendingSend(first, {
      extra: {
        inputs: ["received-0"],
        accountModule: { c: "#-OUT", p: 1, r: 1, ca: "addr-1-0", ci: 0 },
      },
    });
    const loaded = await restart(utxo, { ...first, pendingOperations: [pending] });

    const second = await sync(utxo, loaded);

    expect(second.pendingOperations.map(({ hash }) => hash)).toEqual(["pending"]);
    expect(moduleHistoryOf(second, XPUB).find(op => op.hash === "pending")?.details).toEqual({
      inputs: ["received-0"],
      replaceable: true,
      changeAddress: "addr-1-0",
      changeIndex: 0,
    });

    const spent = [{ address: "addr-0-0", value: 1_000n, holdingId: "received:0" }];
    const replacement = utxoTransaction("replacement", 1_001, spent, [
      { address: OTHER, value: 990n },
    ]);
    chain.operations = [replacement, ...chain.operations];
    chain.height = 1_001;
    const third = await sync(utxo, await restart(utxo, second));

    expect(third.pendingOperations).toEqual([]);
    expect(hashesOf(third)).toEqual(["replacement", "received"]);
  });
});
