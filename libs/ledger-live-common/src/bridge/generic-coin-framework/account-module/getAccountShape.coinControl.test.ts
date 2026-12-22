import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { bitcoinCoinControlConfig } from "../../../families/bitcoin/descriptor/coinControl";
import { bitcoinPickingStrategy } from "../../../families/bitcoin/types";
import { buildIntentData } from "../../../families/bitcoin/bridge/api";
import { createTransaction } from "../createTransaction";
import { accountModuleGetAccountShape } from "./getAccountShape";

const utxos = [
  {
    txid: "aa",
    vout: 0,
    value: 150_000n,
    address: "bc1qreceive0",
    derivationPath: "84'/0'/0'/0/0",
    height: 869_990,
    replaceable: false,
    change: false,
  },
  {
    txid: "bb",
    vout: 1,
    value: 2_000n,
    address: "bc1qreceive1",
    derivationPath: "84'/0'/0'/0/1",
    height: null,
    replaceable: false,
    change: false,
  },
];

const readBatch = jest.fn(async () => ({
  value: {
    balances: [{ asset: { type: "native" }, value: 152_000n, locked: 0n }],
    operations: { items: [] },
    pendingOperations: [],
    utxos,
  },
}));

jest.mock("./host", () => ({
  ...jest.requireActual("./host"),
  getAccountModule: async () => ({
    readBatch: (...args: unknown[]) => (readBatch as any)(...args),
    getFreshAddress: async () => ({
      value: { address: "bc1qreceive2", derivationPath: "84'/0'/0'/0/2" },
    }),
  }),
  getAccountData: async () => ({
    state: { get: async () => ({ version: 1, data: {} }) },
    changes: () => ({ upserted: [], removed: [] }),
  }),
  exportModuleState: async () => ({ version: 1 }),
  underAccountLock: (_uuid: unknown, run: () => unknown) => run(),
}));
jest.mock("../bridge", () => ({ getBridgeApi: async () => ({}) }));
jest.mock("../accountRawAssign", () => ({ getAccountRawAssignHooks: async () => ({}) }));
jest.mock("../buildSubAccounts", () => ({ buildSubAccounts: async () => [] }));

const XPUB =
  "xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz";
const currency = getCryptoCurrencyById("bitcoin");

async function syncedAccount(): Promise<Account> {
  const initialAccount = {
    type: "Account",
    id: `js:2:bitcoin:${XPUB}:native_segwit`,
    currency,
    derivationMode: "native_segwit",
    index: 0,
    xpub: XPUB,
    freshAddress: "bc1qreceive0",
    freshAddressPath: "84'/0'/0'/0/0",
    operations: [],
    pendingOperations: [],
    syncHash: "account-module",
  } as unknown as Account;
  const shape = await accountModuleGetAccountShape("bitcoin", "local")(
    {
      address: "bc1qreceive0",
      currency,
      derivationMode: "native_segwit",
      derivationPath: "84'/0'/0'/0/0",
      index: 0,
      initialAccount,
    } as never,
    { paginationConfig: {} },
  );
  return { ...initialAccount, ...shape } as Account;
}

describe("coin control of an account served by the UTXO account module", () => {
  it("lists the account module's unspent outputs as the coin control rows", async () => {
    const account = await syncedAccount();
    const transaction = createTransaction(account);

    const display = bitcoinCoinControlConfig.getDisplayData({
      account,
      transaction: { ...transaction, amount: new BigNumber(10_000) },
      status: { errors: {}, warnings: {}, txInputs: [], totalSpent: new BigNumber(11_000) },
      locale: "en",
    });

    expect(display?.utxoRows.map(row => [row.rowKey, row.excluded, row.exclusionReason])).toEqual([
      ["aa-0", false, undefined],
      ["bb-1", true, "pickPendingUtxo"],
    ]);
  });

  it("hands the account module the output the user unticks as an exclusion", async () => {
    const account = await syncedAccount();
    const transaction = {
      ...createTransaction(account),
      utxoStrategy: { strategy: bitcoinPickingStrategy.CUSTOM, excludeUTXOs: [] },
    };
    const display = bitcoinCoinControlConfig.getDisplayData({
      account,
      transaction,
      status: { errors: {}, warnings: {}, txInputs: [] },
      locale: "en",
    });

    const patch = bitcoinCoinControlConfig.buildToggleRowExclusionPatch({
      transaction,
      rowKey: "aa-0",
      displayData: display,
    });

    expect(buildIntentData({ ...transaction, ...patch }).utxoStrategy).toEqual({
      strategy: "deep-outputs-first",
      excludedUtxos: ["aa:0"],
    });
  });
});

describe("mempool transactions of an account served by the UTXO account module", () => {
  const operation = (hash: string, optimistic: boolean) => ({
    id: `${hash}-OUT`,
    hash,
    type: "OUT",
    value: 1_000n,
    fee: 100n,
    asset: { type: "native" },
    senders: ["bc1qreceive0"],
    recipients: ["bc1qother"],
    block: null,
    date: new Date(0),
    failed: false,
    ...(optimistic ? { optimistic: true } : {}),
  });

  it("lists a transaction the network holds as an operation with no block", async () => {
    readBatch.mockImplementationOnce(async () => ({
      value: {
        balances: [{ asset: { type: "native" }, value: 152_000n, locked: 0n }],
        operations: { items: [] },
        pendingOperations: [operation("seen", false), operation("sent", true)] as never,
        utxos,
      },
    }));

    const account = await syncedAccount();

    expect(account.operations.map(op => [op.hash, op.blockHeight])).toEqual([["seen", null]]);
    expect(account.pendingOperations.map(op => op.hash)).toEqual(["sent"]);
  });
});
