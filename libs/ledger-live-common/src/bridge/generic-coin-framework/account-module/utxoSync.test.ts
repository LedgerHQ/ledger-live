import BigNumber from "bignumber.js";
import { firstValueFrom } from "rxjs";
import type { HoldingsCoinModuleApi } from "@ledgerhq/account-module-holdings";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { registerCoinModules, resetCoinModulesForTests } from "../../../coin-modules/registry";
import { getCoinFrameworkAccountBridge } from "../accountBridge";

const mockGenericShape = jest.fn();
jest.mock("../getAccountShape", () => ({
  genericGetAccountShape: () => mockGenericShape,
}));
jest.mock("../signer", () => ({ getSigner: async () => ({}) }));
jest.mock("../bridge", () => ({ getBridgeApi: async () => ({}) }));
jest.mock("../accountRawAssign", () => ({ getAccountRawAssignHooks: async () => ({}) }));
jest.mock("../api/context", () => ({ buildContext: () => ({ config: async () => ({}) }) }));

let mockListed = true;
jest.mock("./config", () => ({ isListedAccountModuleCurrency: () => mockListed }));

const mockMaxOperations = jest.fn<number | undefined, []>();
jest.mock("../operationHistoryBound", () => ({
  resolveOperationHistoryBound: () => ({ maxOperations: mockMaxOperations() }),
}));

const XPUB =
  "xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz";
const FOREIGN = "addr-foreign";
const receiveAddress = (index: number) => `addr-0-${index}`;
const changeAddress = (index: number) => `addr-1-${index}`;

type Party = { address: string; value: bigint; holdingId?: string };
type ChainTransaction = { hash: string; height: number; inputs: Party[]; outputs: Party[] };

const chain = {
  height: 100,
  transactions: [] as ChainTransaction[],
  error: undefined as Error | undefined,
};
const walkedFrom = jest.fn();
const deriveAddress = jest.fn();

function operationOf({ hash, height, inputs, outputs }: ChainTransaction) {
  const time = new Date(height * 1000);
  return {
    id: hash,
    type: "NONE",
    senders: [],
    recipients: [],
    value: 0n,
    asset: { type: "native" },
    tx: {
      hash,
      fees: 10n,
      date: time,
      failed: false,
      block: { height, hash: `b${height}`, time },
      holdings: {
        inputs,
        outputs: outputs.map((output, index) => ({ ...output, holdingId: `${hash}:${index}` })),
      },
    },
  };
}

const blockAt = (height: number) => ({ height, hash: `b${height}`, time: new Date(height * 1000) });

const coinModule = {
  lastBlock: async () => blockAt(chain.height),
  getBlockInfo: async (_: unknown, height: number) => blockAt(height),
  deriveAddress: async (_: unknown, request: { chain: number; index: number }) => {
    deriveAddress(request);
    return `addr-${request.chain}-${request.index}`;
  },
  listOperations: async (_: unknown, address: string, { minHeight }: { minHeight: number }) => {
    if (chain.error) throw chain.error;
    walkedFrom(minHeight);
    const items = chain.transactions
      .filter(({ height }) => height >= minHeight)
      .filter(tx => [...tx.inputs, ...tx.outputs].some(party => party.address === address))
      .map(operationOf);
    return { items };
  },
  listPendingOperations: async () => [],
} as unknown as HoldingsCoinModuleApi;

const received: ChainTransaction = {
  hash: "received",
  height: 10,
  inputs: [{ address: FOREIGN, value: 1_010n, holdingId: "funding:0" }],
  outputs: [{ address: receiveAddress(0), value: 1_000n }],
};
const sent: ChainTransaction = {
  hash: "sent",
  height: 98,
  inputs: [{ address: receiveAddress(0), value: 1_000n, holdingId: "received:0" }],
  outputs: [
    { address: FOREIGN, value: 300n },
    { address: changeAddress(0), value: 690n },
  ],
};

const currency = getCryptoCurrencyById("bitcoin");

function newAccount(xpub: string): Account {
  return {
    type: "Account",
    id: `js:2:bitcoin:${xpub}:native_segwit`,
    currency,
    derivationMode: "native_segwit",
    index: 0,
    seedIdentifier: "seed",
    xpub,
    freshAddress: receiveAddress(0),
    freshAddressPath: "84'/0'/0'/0/0",
    blockHeight: 0,
    operations: [],
    pendingOperations: [],
    subAccounts: [],
  } as unknown as Account;
}

async function sync(account: Account): Promise<Account> {
  const bridge = await getCoinFrameworkAccountBridge("bitcoin", "local");
  const update = await firstValueFrom(bridge.sync(account, { paginationConfig: {} }));
  return update(account);
}

const rowsOf = (account: Account) =>
  account.operations.map(({ type, hash, value, fee }) => [
    type,
    hash,
    value.toNumber(),
    fee.toNumber(),
  ]);

const receivedRow = ["IN", "received", 1_000, 0];
const sentRow = ["OUT", "sent", 310, 10];

describe("sync of an account keyed on an extended public key", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockListed = true;
    mockMaxOperations.mockReturnValue(undefined);
    mockGenericShape.mockResolvedValue({ balance: new BigNumber(0) });
    chain.height = 100;
    chain.transactions = [received];
    chain.error = undefined;
    resetCoinModulesForTests();
    registerCoinModules([
      {
        family: "bitcoin",
        supportedCoins: [],
        loadUtxoCoinModule: async () => coinModule,
      } as never,
    ]);
  });
  afterAll(() => resetCoinModulesForTests());

  it("reads the balance, the operations and the next receive address", async () => {
    chain.transactions = [received, sent];

    const account = await sync(newAccount(XPUB));

    expect(account).toMatchObject({
      id: `js:2:bitcoin:${XPUB}:native_segwit`,
      xpub: XPUB,
      freshAddress: receiveAddress(1),
      freshAddressPath: "84'/0'/0'/0/1",
      blockHeight: 100,
      operationsCount: 2,
    });
    expect(account.balance.toNumber()).toBe(690);
    expect(account.spendableBalance.toNumber()).toBe(690);
    expect(rowsOf(account)).toEqual([sentRow, receivedRow]);
    expect(mockGenericShape).not.toHaveBeenCalled();
  });

  it("adds the new operations of a second sync without reading the whole history again", async () => {
    const first = await sync(newAccount(XPUB));
    chain.transactions = [received, sent];
    chain.height = 101;
    walkedFrom.mockClear();

    const second = await sync(first);

    expect(walkedFrom).toHaveBeenCalledWith(94);
    expect(rowsOf(second)).toEqual([sentRow, receivedRow]);
    expect(second.balance.toNumber()).toBe(690);
    expect(second.blockHeight).toBe(101);
  });

  it("drops an operation replaced by another one that spends the same output", async () => {
    chain.transactions = [received, sent];
    const first = await sync(newAccount(XPUB));
    chain.transactions = [received, { ...sent, hash: "replacement", height: 99 }];
    chain.height = 101;

    const second = await sync(first);

    expect(second.operations.map(({ hash }) => hash)).toEqual(["replacement", "received"]);
    expect(second.balance.toNumber()).toBe(690);
  });

  it("adds an operation older than every stored one, on an address found later", async () => {
    chain.transactions = [received];
    const first = await sync(newAccount(XPUB));
    const older: ChainTransaction = {
      ...received,
      hash: "older",
      height: 5,
      inputs: [{ address: FOREIGN, value: 60n, holdingId: "funding:1" }],
      outputs: [{ address: receiveAddress(1), value: 50n }],
    };
    chain.transactions = [older, received];

    const second = await sync(first);

    expect(rowsOf(second)).toEqual([receivedRow, ["IN", "older", 50, 0]]);
    expect(second.balance.toNumber()).toBe(1_050);
  });

  it("reads the whole history again once the cache is cleared", async () => {
    const first = await sync(newAccount(XPUB));

    const second = await sync({ ...first, operations: [], blockHeight: 0 });

    expect(rowsOf(second)).toEqual([receivedRow]);
  });

  it("replaces the rows another bridge stored", async () => {
    const foreignRow = { id: "other", hash: "other", type: "IN", date: new Date(0) };
    const stored = { ...newAccount(XPUB), blockHeight: 90, operations: [foreignRow] };

    const account = await sync(stored as unknown as Account);

    expect(rowsOf(account)).toEqual([receivedRow]);
  });

  it("keeps the newest operations within the history limit", async () => {
    chain.transactions = [received, sent];
    mockMaxOperations.mockReturnValue(1);

    expect(rowsOf(await sync(newAccount(XPUB)))).toEqual([sentRow]);
  });

  it("fails when the coin module fails", async () => {
    chain.error = new Error("explorer down");
    await expect(sync(newAccount(XPUB))).rejects.toThrow("explorer down");
  });

  it("fails for a family with no UTXO coin module", async () => {
    resetCoinModulesForTests();
    await expect(sync(newAccount(XPUB))).rejects.toThrow("No UTXO coin module");
  });

  it("leaves an account keyed on one address to the single-address path", async () => {
    await sync(newAccount("02".padEnd(66, "a")));
    expect(mockGenericShape).toHaveBeenCalledTimes(1);
    expect(deriveAddress).not.toHaveBeenCalled();
  });

  it("leaves a currency off the list to the single-address path", async () => {
    mockListed = false;
    await sync(newAccount(XPUB));
    expect(mockGenericShape).toHaveBeenCalledTimes(1);
    expect(deriveAddress).not.toHaveBeenCalled();
  });
});
