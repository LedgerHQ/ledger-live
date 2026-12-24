import { firstValueFrom } from "rxjs";
import type { A4OperationView } from "@ledgerhq/account-module-framework";
import { fakeA4 } from "@ledgerhq/account-module-framework/test-utils";
import type { HoldingsCoinModuleApi } from "@ledgerhq/account-module-holdings";
import type {
  Balance,
  Operation as CoreOperation,
} from "@ledgerhq/coin-module-framework/api/types";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { fromAccountRaw } from "@ledgerhq/ledger-wallet-framework/serialization/account";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { listen, type Log } from "@ledgerhq/logs";
import { getEnv } from "@shared/env";
import type { Account } from "@ledgerhq/types-live";
import { registerCoinModules, resetCoinModulesForTests } from "../../../coin-modules/registry";
import { getCoinFrameworkAccountBridge } from "../accountBridge";
import { getAccountRawAssignHooks } from "../accountRawAssign";
import {
  ME,
  NATIVE,
  OTHER,
  XPUB,
  blockAt,
  newAccount,
  rowsOf,
  save,
  transfer,
  utxoTransaction,
  type Hooks,
  type Party,
} from "./storage.fixtures";

jest.mock("./config", () => ({
  ...jest.requireActual("./config"),
  isListedAccountModuleCurrency: () => true,
}));
jest.mock("../operationHistoryBound", () => ({ resolveOperationHistoryBound: () => ({}) }));
jest.mock("../signer", () => ({ getSigner: async () => ({}) }));

const chain = { height: 1_000, balances: [] as Balance[], operations: [] as CoreOperation[] };

function concerns({ tx, senders, recipients }: CoreOperation, address: string): boolean {
  const { inputs = [], outputs = [] } =
    (tx as { holdings?: { inputs: Party[]; outputs: Party[] } }).holdings ?? {};
  const parties = [...inputs, ...outputs].map(party => party.address);
  return [...senders, ...recipients, ...parties].includes(address);
}

const listOperations = jest.fn(
  async (_: unknown, address: string, { minHeight = 0 }: { minHeight?: number }) => ({
    items: chain.operations.filter(op => op.tx.block.height >= minHeight && concerns(op, address)),
  }),
);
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
  getOperation: async (_: unknown, hash: string) => {
    const operation = chain.operations.find(({ tx }) => tx.hash === hash);
    if (operation) return operation;
    throw Object.assign(new Error("unknown"), { name: "TransactionNotFoundError" });
  },
};
jest.mock("../api", () => ({ getCoinModuleApi: async () => mockCoinModule }));
const mockBridgeApi = {};
jest.mock("../bridge", () => ({ getBridgeApi: async () => mockBridgeApi }));

let a4: ReturnType<typeof fakeA4>;
let urls: string[];
let logs: Log[];
let stopListening: () => void;
const realFetch = globalThis.fetch;

let a4Config: Record<string, unknown>;
const readConfig = LiveConfig.getValueByKey.bind(LiveConfig);
jest
  .spyOn(LiveConfig, "getValueByKey")
  .mockImplementation(key => (key === "config_generic_a4" ? a4Config : readConfig(key)));

const setConfig = (entry: Record<string, unknown>, rest: Record<string, unknown> = {}) => {
  a4Config = { ...rest, chains: { ethereum: entry, bitcoin: entry } };
};
const ENABLED = { enabled: true };
const REGISTER_ONLY = { registerOnly: true };
const OFF = {};

const a4Block = (height: number) => {
  const { hash, time } = blockAt(height);
  return { hash, height, time: time.toISOString() };
};

function a4Transfer({ hash, height, type = "IN", value = 1n }: Parameters<typeof transfer>[0]) {
  const { senders, recipients, tx } = transfer({ hash, height, type, value });
  const operation = { type, value: String(value), asset: NATIVE, senders, recipients };
  return {
    block: a4Block(height),
    tx: { hash },
    assets: {},
    failed: false,
    fees: String(tx.fees),
    feeAsset: "native",
    feePayer: tx.feesPayer,
    parts: [
      {
        type: "event",
        address: ME,
        eventPath: "coin-framework.operations.v0",
        eventData: { operations: [operation] },
      },
    ],
  } as A4OperationView;
}

const a4UtxoOperation = (
  hash: string,
  height: number,
  native: string,
  senders: string[],
  recipients: string[],
): A4OperationView => ({
  block: a4Block(height),
  tx: { hash },
  assets: { native },
  failed: false,
  fees: "10",
  senders,
  recipients,
});

const a4Utxo = (txHash: string, height: number, address: string, value: bigint, vout = 0) => ({
  block: a4Block(height),
  address,
  value: String(value),
  txHash,
  scriptHex: "00",
  outputIndex: vout,
});

type Case = { network: string; key: string; overrides: Partial<Account>; fill: () => void };

const singleAddress: Case = {
  network: "evm",
  key: ME,
  overrides: {
    id: `js:2:ethereum:${ME}:`,
    currency: getCryptoCurrencyById("ethereum"),
    freshAddress: ME,
    freshAddressPath: "44'/60'/0'/0/0",
  },
  fill: () => {
    const transfers = [
      { hash: "sent", height: 980, type: "OUT", value: 300n },
      { hash: "received", height: 900, value: 1_000n },
    ];
    chain.balances = [{ value: 695n, asset: NATIVE }];
    chain.operations = transfers.map(transfer);
    a4.state.operations = transfers.map(a4Transfer);
  },
};

const received = () =>
  utxoTransaction(
    "received",
    900,
    [{ address: OTHER, value: 1_010n, holdingId: "funding:0" }],
    [{ address: "addr-0-0", value: 1_000n }],
  );
const spend = (hash: string, outputs: Party[]) =>
  utxoTransaction(
    hash,
    980,
    [{ address: "addr-0-0", value: 1_000n, holdingId: "received:0" }],
    outputs,
  );
const a4Received = () => a4UtxoOperation("received", 900, "1000", [OTHER], ["addr-0-0"]);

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
  fill: () => {
    const outputs = [
      { address: OTHER, value: 300n },
      { address: "addr-1-0", value: 690n },
    ];
    chain.operations = [spend("sent", outputs), received()];
    a4.state.used.set("addr-0-0", a4Block(980)).set("addr-1-0", a4Block(980));
    a4.state.operations = [
      a4UtxoOperation("sent", 980, "-310", ["addr-0-0"], [OTHER, "addr-1-0"]),
      a4Received(),
    ];
    a4.state.utxos = [a4Utxo("sent", 980, "addr-1-0", 690n, 1)];
  },
};

const cases: [string, Case][] = [
  ["a single address", singleAddress],
  ["an extended public key", utxo],
];

async function sync({ network }: Case, account: Account): Promise<Account> {
  listOperations.mockClear();
  a4.state.requests = [];
  urls = [];
  logs = [];
  const bridge = await getCoinFrameworkAccountBridge(network, "local");
  const update = await firstValueFrom(bridge.sync(account, { paginationConfig: {} }));
  return update(account);
}

async function restart({ network }: Case, account: Account): Promise<Account> {
  const hooks = (await getAccountRawAssignHooks(network)) as Hooks;
  return fromAccountRaw(save(account, hooks), hooks);
}

function moveTo(height: number) {
  chain.height = height;
  a4.state.tip = a4Block(height);
}

const readA4 = () => a4.state.requests.some(request => request.endsWith("/state/operations"));
const registered = ({ key }: Case) => a4.state.accounts.get(a4.idOf(key))?.addresses ?? [];
const readCoinModule = () => listOperations.mock.calls.length > 0;
const logged = (decision: string) =>
  logs.some(
    ({ type, message }) => /^account-module-.*: a4$/.test(type) && message?.includes(decision),
  );

beforeEach(() => {
  a4 = fakeA4();
  urls = [];
  globalThis.fetch = jest.fn((url: string, init: RequestInit) => {
    urls.push(url);
    return a4.fetch(url, init);
  }) as never;
  stopListening = listen(entry => logs.push(entry));
  Object.assign(chain, { balances: [], operations: [] });
  moveTo(1_000);
  setConfig(OFF);
  resetCoinModulesForTests();
  registerCoinModules([
    {
      family: "bitcoin",
      supportedCoins: [],
      loadUtxoCoinModule: async () => mockCoinModule as unknown as HoldingsCoinModuleApi,
    } as never,
  ]);
});
afterEach(() => {
  stopListening();
  globalThis.fetch = realFetch;
});
afterAll(() => resetCoinModulesForTests());

describe.each(cases)("A4 for an account keyed on %s", (_, account) => {
  beforeEach(() => account.fill());

  it("reads A4 and registers the account when enabled", async () => {
    setConfig(ENABLED);
    const synced = await sync(account, newAccount(account));

    expect(readA4()).toBe(true);
    expect(registered(account)).not.toEqual([]);
    expect(readCoinModule()).toBe(false);
    expect(logged("read_served_by_a4")).toBe(true);
    expect(rowsOf(synced)).toHaveLength(2);
  });

  it("reads the coin module and only registers the account in registerOnly", async () => {
    setConfig(REGISTER_ONLY);
    const synced = await sync(account, newAccount(account));

    expect(readA4()).toBe(false);
    expect(registered(account)).not.toEqual([]);
    expect(readCoinModule()).toBe(true);
    expect(rowsOf(synced)).toHaveLength(2);
  });

  it("makes no request to A4 when off", async () => {
    const synced = await sync(account, newAccount(account));

    expect(urls).toEqual([]);
    expect(readCoinModule()).toBe(true);
    expect(rowsOf(synced)).toHaveLength(2);
  });

  it("applies a new mode, then a new environment, at the next sync", async () => {
    const first = await sync(account, newAccount(account));
    expect(urls).toEqual([]);

    setConfig(ENABLED);
    const second = await sync(account, first);
    expect(readA4()).toBe(true);
    expect(urls.every(url => url.startsWith(getEnv("A4_URL_PRD")))).toBe(true);

    setConfig({ ...ENABLED, environment: "stg" });
    const third = await sync(account, second);
    expect(readA4()).toBe(true);
    expect(urls.every(url => url.startsWith(getEnv("A4_URL_STG")))).toBe(true);

    setConfig(OFF);
    await sync(account, third);
    expect(urls).toEqual([]);
  });

  it("applies a new retry count at the next sync", async () => {
    const otherDatacenter = () => ({ path: /\/addresses$/, status: 412 });
    setConfig(ENABLED);
    const first = await sync(account, newAccount(account));

    setConfig(ENABLED, { maxDcRoamRetries: 0 });
    a4.state.failNext = [otherDatacenter()];
    const second = await sync(account, first);
    expect(logged("read_failover_to_coin_module")).toBe(true);

    setConfig(ENABLED, { maxDcRoamRetries: 2 });
    a4.state.failNext = [otherDatacenter(), otherDatacenter()];
    await sync(account, second);
    expect(logged("read_failover_to_coin_module")).toBe(false);
    expect(logged("read_served_by_a4")).toBe(true);
  });

  it.each([
    [
      "fails",
      () => {
        a4.state.failNext = [{ path: /\/state\/operations$/, status: 500 }];
      },
    ],
    [
      "has not synchronized the account yet",
      () => {
        a4.state.status = "Waiting";
      },
    ],
    [
      "cannot be reached",
      () => {
        globalThis.fetch = jest.fn().mockRejectedValue(new Error("offline"));
      },
    ],
  ])("syncs through the coin module and logs it when A4 %s", async (_, breakA4) => {
    const expected = rowsOf(await sync(account, newAccount(account)));
    setConfig(ENABLED);
    breakA4();

    const synced = await sync(account, newAccount(account));

    expect(rowsOf(synced)).toEqual(expected);
    expect(readCoinModule()).toBe(true);
    expect(logged("read_failover_to_coin_module")).toBe(true);
  });

  it("keeps the same rows from off to enabled and back, across restarts", async () => {
    const off = await sync(account, newAccount(account));

    setConfig(ENABLED);
    moveTo(1_001);
    const enabled = await sync(account, await restart(account, off));
    expect(logged("read_served_by_a4")).toBe(true);

    setConfig(OFF);
    moveTo(1_002);
    const back = await sync(account, await restart(account, enabled));

    expect(rowsOf(off)).toHaveLength(2);
    expect(rowsOf(enabled)).toEqual(rowsOf(off));
    expect(rowsOf(back)).toEqual(rowsOf(off));
    expect(enabled.balance).toEqual(off.balance);
    expect(back.balance).toEqual(off.balance);
  });
});

it("shows a UTXO self-send as one row while A4 is on, two rows otherwise", async () => {
  chain.operations = [spend("self", [{ address: "addr-0-1", value: 990n }]), received()];
  a4.state.used.set("addr-0-0", a4Block(980)).set("addr-0-1", a4Block(980));
  a4.state.operations = [
    a4UtxoOperation("self", 980, "-10", ["addr-0-0"], ["addr-0-1"]),
    a4Received(),
  ];
  a4.state.utxos = [a4Utxo("self", 980, "addr-0-1", 990n)];
  const selfSendTypes = ({ operations }: Account) =>
    operations
      .filter(({ hash }) => hash === "self")
      .map(({ type }) => type)
      .sort((a, b) => a.localeCompare(b));

  const off = await sync(utxo, newAccount(utxo));
  setConfig(ENABLED);
  const enabled = await sync(utxo, off);
  expect(logged("read_served_by_a4")).toBe(true);
  setConfig(OFF);
  const back = await sync(utxo, enabled);

  expect(selfSendTypes(off)).toEqual(["IN", "OUT"]);
  expect(selfSendTypes(enabled)).toEqual(["OUT"]);
  expect(selfSendTypes(back)).toEqual(["IN", "OUT"]);
  expect(enabled.balance).toEqual(off.balance);
});
