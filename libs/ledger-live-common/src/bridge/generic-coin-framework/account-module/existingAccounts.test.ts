import type { AxiosResponse } from "axios";
import BigNumber from "bignumber.js";
import { firstValueFrom } from "rxjs";
import type { CraftedAccountTransaction } from "@ledgerhq/account-module-framework";
import type { HoldingsCoinModuleApi } from "@ledgerhq/account-module-holdings";
import type { BitcoinAccount } from "@ledgerhq/coin-bitcoin/types";
import type { Operation as CoreOperation } from "@ledgerhq/coin-module-framework/api/types";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import network from "@ledgerhq/live-network/network";
import type { Account, Operation, SignedOperation } from "@ledgerhq/types-live";
import cryptoFactory from "@ledgerhq/wallet-btc/crypto/factory";
import wallet, { DerivationModes } from "@ledgerhq/wallet-btc/index";
import { fromAccountRaw, toAccountRaw } from "../../../account/serialization";
import { coinModuleLoaders } from "../../../coin-modules/loaders";
import { registerCoinModules, resetCoinModulesForTests } from "../../../coin-modules/registry";
import { bitcoinConfig } from "../../../families/bitcoin/config";
import { clearBridgeCache, getAccountBridgeByFamily } from "../../impl";
import { setAccountModuleCurrencies } from "./config";
import { toCraftedRaw } from "./crafted";
import {
  ME,
  NATIVE,
  XPUB,
  blockAt,
  hashesOf,
  newAccount,
  pendingSend,
  rowsOf,
  transfer,
  utxoTransaction,
  type Party,
} from "./storage.fixtures";

jest.mock("@ledgerhq/live-network/network");
jest.mock("../a4/client/registration", () => ({ ensureA4Registered: jest.fn() }));
jest.mock("../a4/config", () => ({
  ...jest.requireActual("../a4/config"),
  resolveA4ChainConfig: () => ({ read: false, register: false }),
}));
jest.mock("../signer", () => ({ getSigner: async () => ({}) }));
jest.mock("../bridge", () => ({ getBridgeApi: async () => ({}) }));

const chain = { height: 1_000, operations: [] as CoreOperation[] };

const addressAt = (currency: CryptoCurrency, change: number, index: number) =>
  cryptoFactory(currency.id as never).getAddress(
    DerivationModes.NATIVE_SEGWIT,
    XPUB,
    change,
    index,
  );

type Holdings = { inputs: Party[]; outputs: Party[] };
const holdingsOf = ({ tx }: CoreOperation) =>
  (tx as { holdings?: Holdings }).holdings ?? { inputs: [], outputs: [] };
const concerns = (op: CoreOperation, address: string) => {
  const { inputs, outputs } = holdingsOf(op);
  const parties = [...inputs, ...outputs].map(party => party.address);
  return [...op.senders, ...op.recipients, ...parties].includes(address);
};
const operationsOf = (address: string, minHeight = 0) =>
  chain.operations.filter(op => op.tx.block.height >= minHeight && concerns(op, address));

const listOperations = jest.fn(
  async (_: unknown, address: string, { minHeight }: { minHeight?: number }) => ({
    items: operationsOf(address, minHeight),
  }),
);
const broadcast = jest.fn(async (..._args: unknown[]) => "sent-by-the-module");
const mockCoinModule = {
  lastBlock: async () => blockAt(chain.height),
  getBlockInfo: async (_: unknown, height: number) => blockAt(height),
  getBalance: async () => [{ value: 1_000n, asset: NATIVE }],
  getStakes: async () => ({ items: [] }),
  getNextSequence: async () => 0n,
  deriveAddress: async (
    _: unknown,
    { chain: change, index }: { chain: number; index: number },
  ): Promise<string> => addressAt(mockCurrency, change, index),
  listOperations,
  listPendingOperations: async () => [],
  getOperation: async () => {
    throw Object.assign(new Error("unknown"), { name: "TransactionNotFoundError" });
  },
  broadcast,
};
let mockCurrency = getCryptoCurrencyById("bitcoin");
jest.mock("../api", () => ({ getCoinModuleApi: async () => mockCoinModule }));

const explorerTransaction = (op: CoreOperation) => {
  const { inputs, outputs } = holdingsOf(op);
  const { hash, block, fees } = op.tx;
  const outpointOf = (party: Party) => party.holdingId?.split(":") ?? [];
  return {
    id: hash,
    hash,
    received_at: block.time?.toISOString(),
    block: { height: block.height, hash: block.hash, time: block.time?.toISOString() },
    fees: Number(fees),
    inputs: inputs.map(party => ({
      address: party.address,
      value: String(party.value),
      output_hash: outpointOf(party)[0],
      output_index: Number(outpointOf(party)[1]),
      sequence: 0xffffffff,
    })),
    outputs: outputs.map((party, index) => ({
      address: party.address,
      value: String(party.value),
      output_index: index,
    })),
  };
};

const explorerSend = jest.fn();
const explorer = jest.mocked(network);
function answerOfExplorer(path: string, params: { from_height?: number } = {}): unknown {
  const [resource, id, action] = path.split("/");
  if (path === "block/current") return blockAt(chain.height);
  if (path === "fees") return { "2": 3_000, "3": 2_000, "6": 1_000 };
  if (path === "network") return { relay_fee: "0.00001000" };
  if (path === "tx/send") return explorerSend() ?? { result: "sent-by-the-explorer" };
  if (resource === "block") return [blockAt(Number(id))];
  if (resource === "tx" && action === "hex") return { hex: "00" };
  if (resource === "tx") return { outputs: [] };
  if (path.endsWith("/pending")) return [];
  return { data: operationsOf(id, params.from_height).map(explorerTransaction), token: null };
}
const lowestHeightAskedToExplorer = (address: string) =>
  Math.min(
    ...explorer.mock.calls.flatMap(([{ url, params }]) =>
      url?.endsWith(`/address/${address}/txs`) ? [params.from_height] : [],
    ),
  );

const list = (...currencyIds: string[]) => setAccountModuleCurrencies(() => currencyIds);

const bridgeOf = ({ currency, id }: Account) => getAccountBridgeByFamily(currency.family, id);

async function sync(account: Account): Promise<Account> {
  jest.clearAllMocks();
  const bridge = await bridgeOf(account);
  const update = await firstValueFrom(bridge.sync(account, { paginationConfig: {} }));
  return update(account);
}

const save = async (account: Account) => JSON.parse(JSON.stringify(await toAccountRaw(account)));
async function restart(account: Account): Promise<Account> {
  const raw = await save(account);
  wallet.storages = {};
  return fromAccountRaw(raw);
}

const rowsWithoutFeeOf = (account: Account) =>
  rowsOf(account).map(([id, type, value, , blockHeight]) => [id, type, value, blockHeight]);
const utxosOf = (account: Account) =>
  (account as BitcoinAccount).bitcoinResources?.utxos.map(
    ({ hash, outputIndex, value }) => `${hash}-${outputIndex}: ${value}`,
  );
const pendingHashesOf = ({ pendingOperations }: Account) => pendingOperations.map(op => op.hash);

function accountOf(currency: CryptoCurrency): Account {
  const isUtxo = currency.family === "bitcoin";
  const derivationMode = isUtxo ? "native_segwit" : "";
  const key = isUtxo ? XPUB : ME;
  return newAccount({
    overrides: {
      id: `js:2:${currency.id}:${key}:${derivationMode}`,
      currency,
      derivationMode,
      freshAddress: key,
      freshAddressPath: isUtxo ? `84'/${currency.coinType}'/0'/0/0` : "44'/60'/0'/0/0",
      ...(isUtxo ? { xpub: XPUB } : {}),
    },
  });
}

async function sendFrom(account: Account, amount: number) {
  const bridge = await bridgeOf(account);
  const recipient = await addressAt(account.currency, 0, 500);
  const transaction = await bridge.prepareTransaction(account, {
    ...bridge.createTransaction(account),
    recipient,
    amount: new BigNumber(amount),
  });
  return bridge.getTransactionStatus(account, transaction);
}

beforeAll(() => {
  LiveConfig.setConfig(bitcoinConfig);
  resetCoinModulesForTests();
  registerCoinModules(
    coinModuleLoaders
      .filter(({ family }) => ["bitcoin", "evm"].includes(family))
      .map(loader =>
        loader.family === "bitcoin"
          ? {
              ...loader,
              loadUtxoCoinModule: async () => mockCoinModule as unknown as HoldingsCoinModuleApi,
            }
          : loader,
      ),
  );
});
beforeEach(() => {
  list();
  clearBridgeCache();
  wallet.storages = {};
  Object.assign(chain, { height: 1_000, operations: [] });
  explorer.mockImplementation(
    async ({ url, params }) =>
      ({
        data: answerOfExplorer(url?.split(/\/v4\/[^/]+\//)[1] ?? "", params),
        status: 200,
      }) as AxiosResponse,
  );
});
afterAll(() => {
  list();
  resetCoinModulesForTests();
  clearBridgeCache();
});

const received = (address: string, hash: string, height: number, value = 100_000n) =>
  utxoTransaction(
    hash,
    height,
    [{ address: "foreign", value: value + 10n, holdingId: `funding-${hash}:0` }],
    [{ address, value }],
  );

describe.each(["bitcoin", "litecoin"])("a stored %s account", currencyId => {
  const currency = getCryptoCurrencyById(currencyId);
  let address: string;

  beforeEach(async () => {
    mockCurrency = currency;
    address = await addressAt(currency, 0, 0);
    const change = await addressAt(currency, 1, 0);
    const spent = [{ address, value: 100_000n, holdingId: "first:0" }];
    chain.operations = [
      received(address, "third", 990, 50_000n),
      utxoTransaction("second", 980, spent, [
        { address: "foreign", value: 29_990n },
        { address: change, value: 70_000n },
      ]),
      received(address, "first", 970),
    ];
  });

  const stored = async () => restart(await sync(accountOf(currency)));

  it("keeps its id and operations when its currency is listed", async () => {
    const legacy = await stored();
    list(currencyId);

    const listed = await sync(await restart(legacy));

    expect(listed.id).toBe(legacy.id);
    expect(hashesOf(listed)).toEqual(["third", "second", "first"]);
    expect(rowsWithoutFeeOf(listed)).toEqual(rowsWithoutFeeOf(legacy));
    expect(listed.balance).toEqual(legacy.balance);
    expect(explorer).not.toHaveBeenCalled();
  });

  it("shows its stored data until the first module sync, even after a failed one", async () => {
    const legacy = await stored();
    list(currencyId);

    const loaded = await restart(legacy);
    listOperations.mockRejectedValueOnce(new Error("offline"));
    await expect(sync(loaded)).rejects.toThrow("offline");

    expect(loaded.balance.toNumber()).toBe(120_000);
    expect(rowsOf(loaded)).toEqual(rowsOf(legacy));
    expect(utxosOf(loaded)).toEqual(utxosOf(legacy));
    expect(utxosOf(loaded)).toHaveLength(2);
  });

  it("keeps the data of its legacy bridge unchanged while listed", async () => {
    const legacy = await save(await stored());
    list(currencyId);

    const listed = await save(await sync(await fromAccountRaw(legacy)));

    expect(legacy.bitcoinResources.walletAccount).toBeDefined();
    expect(listed.bitcoinResources).toEqual(legacy.bitcoinResources);
  });

  it("resumes on its legacy bridge without a full rescan, and can send", async () => {
    const legacy = await stored();
    list(currencyId);
    const listed = await restart(await sync(legacy));
    list();
    chain.operations = [received(address, "after", 1_001, 7_000n), ...chain.operations];
    chain.height = 1_002;

    const back = await sync(await restart(listed));

    expect(lowestHeightAskedToExplorer(address)).toBe(991);
    expect(hashesOf(back)).toEqual(["after", "third", "second", "first"]);
    expect(back.balance.toNumber()).toBe(127_000);
    expect((await sendFrom(back, 122_000)).errors).toEqual({});
  });

  it("returns to its legacy bridge in one sync when it was added while listed", async () => {
    list(currencyId);
    const added = await restart(await sync(accountOf(currency)));
    list();
    const unlisted = await restart(added);
    await expect(sendFrom(unlisted, 60_000)).rejects.toThrow("AccountNeedResync");

    const back = await sync(unlisted);

    expect(rowsWithoutFeeOf(back)).toEqual(rowsWithoutFeeOf(added));
    expect(back.balance).toEqual(added.balance);
    expect((await sendFrom(back, 60_000)).errors).toEqual({});
  });

  it("comes back to the list without a duplicate or a lost operation", async () => {
    list(currencyId);
    const listed = await restart(await sync(await stored()));
    list();
    chain.operations = [received(address, "between", 1_001, 7_000n), ...chain.operations];
    chain.height = 1_002;
    const unlisted = await sync(await restart(listed));
    list(currencyId);

    const relisted = await sync(await restart(unlisted));

    expect(rowsWithoutFeeOf(relisted)).toEqual(rowsWithoutFeeOf(unlisted));
    expect(hashesOf(relisted)).toEqual(["between", "third", "second", "first"]);
  });

  it.each<[string, string[], string[], Operation["extra"]]>([
    ["to the module", [], [currencyId], { inputRefs: [{ hash: "third", outputIndex: 0 }] }],
    ["to the legacy bridge", [currencyId], [], { accountModule: { c: "#-OUT" } }],
  ])("keeps a pending send across the move %s", async (_, before, after, extra) => {
    list(...before);
    const synced = await sync(await stored());
    const pending = pendingSend(synced, { extra: { inputs: ["third-0"], ...(extra as object) } });
    const saved = await restart({ ...synced, pendingOperations: [pending] });
    list(...after);

    const moved = await sync(await restart(saved));

    expect(pendingHashesOf(moved)).toEqual(["pending"]);

    const spent = [{ address, value: 50_000n, holdingId: "third:0" }];
    const confirmed = utxoTransaction("pending", 1_001, spent, [
      { address: "foreign", value: 49_990n },
    ]);
    chain.operations = [confirmed, ...chain.operations];
    chain.height = 1_002;
    const settled = await sync(await restart(moved));

    expect(pendingHashesOf(settled)).toEqual([]);
    expect(hashesOf(settled)).toEqual(["pending", "third", "second", "first"]);
  });

  it.each([
    ["with", true],
    ["without", false],
  ])(
    "broadcasts after the move back a send signed while listed, %s legacy data",
    async (_, has) => {
      const legacy = has ? await stored() : accountOf(currency);
      list(currencyId);
      const listed = await sync(legacy);
      const signedOperation = signedByModule(listed);
      list();

      const account = await restart(listed);
      const sent = await (await bridgeOf(account)).broadcast({ account, signedOperation });

      expect(sent.hash).toBe("sent-by-the-module");
      expect(broadcast).toHaveBeenCalledTimes(1);
      expect(explorerSend).not.toHaveBeenCalled();
    },
  );
});

function signedByModule(account: Account): SignedOperation {
  const operation = pendingSend(account, { hash: "", extra: { inputs: ["third-0"] } });
  const crafted: CraftedAccountTransaction = {
    transaction: "unsigned",
    operation: {
      id: "#-OUT",
      type: "OUT",
      asset: NATIVE,
      value: 310n,
      senders: [],
      recipients: [],
      details: { inputs: ["third-0"] },
      hash: "",
      fee: 10n,
      date: new Date(0),
      failed: false,
      block: null,
      optimistic: true,
    },
  };
  return {
    operation,
    signature: "signed",
    rawData: { accountModule: toCraftedRaw(crafted) },
  };
}

describe("a stored account of a family already on the generic bridge", () => {
  const ethereum = getCryptoCurrencyById("ethereum");
  beforeEach(() => {
    chain.operations = [
      transfer({ hash: "third", height: 990 }),
      transfer({ hash: "second", height: 980, type: "OUT" }),
      transfer({ hash: "first", height: 970 }),
    ];
  });

  it("keeps its id and operations when listed, unlisted, then listed again", async () => {
    const legacy = await restart(await sync(accountOf(ethereum)));
    list("ethereum");
    const listed = await restart(await sync(await restart(legacy)));
    list();
    chain.operations = [transfer({ hash: "between", height: 1_001 }), ...chain.operations];
    chain.height = 1_002;
    const unlisted = await restart(await sync(listed));
    list("ethereum");
    const relisted = await sync(await restart(unlisted));

    expect(listed.id).toBe(legacy.id);
    expect(rowsWithoutFeeOf(listed)).toEqual(rowsWithoutFeeOf(legacy));
    expect(hashesOf(listed)).toEqual(["third", "second", "first"]);
    expect(rowsWithoutFeeOf(relisted)).toEqual(rowsWithoutFeeOf(unlisted));
    expect(hashesOf(relisted)).toEqual(["between", "third", "second", "first"]);
  });

  it("shows its stored data after a failed first module sync", async () => {
    const legacy = await restart(await sync(accountOf(ethereum)));
    list("ethereum");
    const loaded = await restart(legacy);
    listOperations.mockRejectedValueOnce(new Error("offline"));

    await expect(sync(loaded)).rejects.toThrow("offline");

    expect(rowsOf(loaded)).toEqual(rowsOf(legacy));
    expect(loaded.balance).toEqual(legacy.balance);
  });

  it.each([
    ["to the module", [], ["ethereum"]],
    ["back from the module", ["ethereum"], []],
  ])("keeps a pending send across the move %s", async (_, before, after) => {
    list(...before);
    const synced = await sync(accountOf(ethereum));
    const pending = pendingSend(synced, { transactionSequenceNumber: new BigNumber(981) });
    const saved = await restart({ ...synced, pendingOperations: [pending] });
    list(...after);

    expect(pendingHashesOf(await sync(await restart(saved)))).toEqual(["pending"]);
  });
});
