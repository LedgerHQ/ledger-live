import type { Account } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genericGetAccountShape } from "../getAccountShape";
import { utxoGetAccountShape } from "./getUtxoAccountShape";
import { ME, OTHER, XPUB, blockAt } from "./storage.fixtures";

jest.mock("./config", () => ({
  ...jest.requireActual("./config"),
  isListedAccountModuleCurrency: () => true,
}));
jest.mock("../operationHistoryBound", () => ({ resolveOperationHistoryBound: () => ({}) }));
jest.mock("../accountRawAssign", () => ({ getAccountRawAssignHooks: async () => ({}) }));
jest.mock("../api/context", () => ({ buildContext: () => ({ config: async () => ({}) }) }));
jest.mock("../api", () => ({
  getCoinModuleApi: async () => ({ lastBlock: async () => blockAt(100) }),
}));
let mockBridgeApi: Record<string, unknown> = {};
jest.mock("../bridge", () => ({ getBridgeApi: async () => mockBridgeApi }));

type Read = { succeed: () => void; fail: (error: Error) => void };
let reads: Read[];
let freshAddressReads: (() => void)[];
const mockModule = {
  readBatch: () =>
    new Promise((resolve, reject) => {
      reads.push({ succeed: () => resolve({ value: { balances: [] } }), fail: reject });
    }),
  getFreshAddress: () =>
    new Promise(resolve => {
      const value = { address: "fresh", derivationPath: "84'/0'/0'/0/0" };
      freshAddressReads.push(() => resolve({ value }));
    }),
};
jest.mock("./host", () => ({
  ...jest.requireActual("./host"),
  getAccountModule: async () => mockModule,
  getUtxoAccountModule: async () => mockModule,
}));

const settle = () => new Promise(resolve => setTimeout(resolve, 5));

type Key = {
  currencyId: string;
  derivationMode?: string;
  address: string;
  publicKey?: string;
  idFromPublicKey?: boolean;
};

const ETHEREUM: Key = { currencyId: "ethereum", address: ME };
const BITCOIN: Key = {
  currencyId: "bitcoin",
  derivationMode: "native_segwit",
  address: "",
  publicKey: XPUB,
};
const APTOS: Key = {
  currencyId: "aptos",
  derivationMode: "aptos",
  address: "0x445fa0013887abd1a0c14acdec6e48090e0ad3fed3e08202aac15ca14f3be26b",
  publicKey: "d1a8c6a1cdd52dd40c7ea61ee4571fb51fcae440a594c1eca18636928f1d3956",
};
const STACKS: Key = {
  currencyId: "stacks",
  address: "SP3KS7VMY2ZNE6SB88PHR4SKRK2EEPHS8N8MCCBR9",
  publicKey: "022a460decc9dba8c452927fecb33d7ae25a8d79dc5442b84feaf8f3aa0e2b575d",
  idFromPublicKey: true,
};

async function sync(key: Key, initialAccount?: Partial<Account>, index = 0) {
  const { currencyId, derivationMode = "", address, publicKey, idFromPublicKey } = key;
  mockBridgeApi = { accountIdFromPublicKey: idFromPublicKey };
  const currency = getCryptoCurrencyById(currencyId);
  const getShape =
    currencyId === "bitcoin"
      ? utxoGetAccountShape(currency.family, XPUB)
      : genericGetAccountShape(currency.family, "local");
  const shape = await getShape(
    {
      address,
      currency,
      derivationMode,
      derivationPath: "84'/0'/0'/0/0",
      index,
      initialAccount,
      rest: { publicKey },
    } as never,
    { paginationConfig: {}, blacklistedTokenIds: [] },
  );
  return {
    currency,
    derivationMode,
    index,
    freshAddress: address,
    pendingOperations: [],
    subAccounts: [],
    ...shape,
  } as unknown as Account;
}

async function succeedAll() {
  await settle();
  reads.forEach(read => read.succeed());
  await settle();
  freshAddressReads.forEach(resolve => resolve());
}

beforeEach(() => {
  reads = [];
  freshAddressReads = [];
});

describe.each([
  ["an address", ETHEREUM],
  ["an extended public key", BITCOIN],
  ["a public key, with an address in its id", APTOS],
  ["a public key held by its id", STACKS],
])("the syncs of an account keyed on %s", (_, key) => {
  it("read one after the other, from the scan to the added account", async () => {
    const scan = sync(key);
    await succeedAll();
    const added = await scan;

    const rescan = sync(key);
    await settle();
    const refresh = sync(key, added);
    await settle();
    expect(reads).toHaveLength(2);

    await succeedAll();
    await rescan;
    await settle();
    expect(reads).toHaveLength(3);

    await succeedAll();
    await refresh;
  });

  it("read at the same time as another account", async () => {
    const syncs = [sync(key, undefined, 0), sync(key, undefined, 1)];
    await settle();
    expect(reads).toHaveLength(2);
    await succeedAll();
    await Promise.all(syncs);
  });

  it("go on after a failed read", async () => {
    const failed = sync(key);
    const next = sync(key);
    await settle();
    reads[0].fail(new Error("offline"));
    await expect(failed).rejects.toThrow("offline");
    await succeedAll();
    await expect(next).resolves.toBeDefined();
  });
});

it("holds the account of an extended public key until its fresh address is read", async () => {
  const first = sync(BITCOIN);
  const second = sync(BITCOIN);
  await settle();
  reads[0].succeed();
  await settle();
  expect(freshAddressReads).toHaveLength(1);
  expect(reads).toHaveLength(1);

  freshAddressReads[0]();
  await first;
  await succeedAll();
  await second;
});

it("syncs an account that no descriptor can express, without waiting", async () => {
  const withoutPublicKey = { ...APTOS, publicKey: undefined, address: OTHER };
  const syncs = [sync(withoutPublicKey), sync(withoutPublicKey)];
  await settle();
  expect(reads).toHaveLength(2);
  await succeedAll();
  await expect(Promise.all(syncs)).resolves.toHaveLength(2);
});
