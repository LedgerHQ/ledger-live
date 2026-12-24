import BigNumber from "bignumber.js";
import type {
  HoldingsAccountState,
  HoldingsCoinModuleApi,
} from "@ledgerhq/account-module-holdings";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { registerCoinModules, resetCoinModulesForTests } from "../../../coin-modules/registry";
import { genericEstimateMaxSpendable } from "../estimateMaxSpendable";
import { genericGetTransactionStatus } from "../getTransactionStatus";
import { genericPrepareTransaction } from "../prepareTransaction";
import type { GenericTransaction } from "../types";

jest.mock("./config", () => ({ isListedAccountModuleCurrency: () => true }));
jest.mock("../bridge", () => ({ getBridgeApi: async () => ({}) }));
jest.mock("../api/context", () => ({ buildContext: () => ({ config: async () => ({}) }) }));

const XPUB =
  "xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz";
const FEE = 10n;

type Candidate = { holdingId: string; path: string; value: bigint };
type Intent = {
  amount: bigint;
  useAllAmount?: boolean;
  sequence?: bigint;
  data: { candidates: Candidate[] };
};

const fundsOf = (intent: Intent) =>
  intent.data.candidates.reduce((sum, { value }) => sum + value, 0n);

const listOperations = jest.fn();
const estimateFees = jest.fn(async (_: unknown, intent: Intent) => ({
  value: FEE,
  ...(intent.useAllAmount ? { parameters: { amount: fundsOf(intent) - FEE } } : {}),
}));
const validateIntent = jest.fn(async (_: unknown, intent: Intent) => {
  const amount = intent.useAllAmount ? fundsOf(intent) - FEE : intent.amount;
  const totalSpent = amount + FEE;
  return {
    errors: totalSpent > fundsOf(intent) ? { amount: new Error("NotEnoughBalance") } : {},
    warnings: {},
    estimatedFees: FEE,
    amount,
    totalSpent,
  };
});

const blockAt = (height: number) => ({ height, hash: `b${height}`, time: new Date(height * 1000) });
const coinModule = {
  lastBlock: async () => blockAt(100),
  getBlockInfo: async (_: unknown, height: number) => blockAt(height),
  deriveAddress: async (_: unknown, { chain, index }: { chain: number; index: number }) =>
    `addr-${chain}-${index}`,
  listOperations,
  listPendingOperations: async () => [],
  estimateFees,
  validateIntent,
} as unknown as HoldingsCoinModuleApi;

const utxo = (txid: string, index: number, value: string) => ({
  txid,
  vout: 0,
  value,
  address: `addr-0-${index}`,
  height: 10,
  replaceable: false,
});

function syncedState() {
  const utxos = [utxo("first", 0, "600"), utxo("second", 1, "400")];
  const data: HoldingsAccountState = {
    syncedHeight: 100,
    refreshedAt: 1,
    anchor: null,
    addresses: [
      { address: "addr-0-0", chain: 0, index: 0 },
      { address: "addr-0-1", chain: 0, index: 1 },
    ],
    confirmedUtxos: utxos,
    utxos,
  };
  return { version: 2, data };
}

function newAccount(overrides: Partial<Account> = {}): Account {
  return {
    type: "Account",
    id: `js:2:bitcoin:${XPUB}:native_segwit`,
    currency: getCryptoCurrencyById("bitcoin"),
    derivationMode: "native_segwit",
    index: 0,
    xpub: XPUB,
    freshAddress: "addr-0-2",
    freshAddressPath: "84'/0'/0'/0/2",
    balance: new BigNumber(1_000),
    spendableBalance: new BigNumber(1_000),
    operations: [],
    pendingOperations: [],
    subAccounts: [],
    accountModule: { state: syncedState() },
    ...overrides,
  } as unknown as Account;
}

const send = {
  family: "bitcoin",
  mode: "send",
  recipient: "addr-foreign",
  amount: new BigNumber(300),
  nonce: new BigNumber(0),
} as GenericTransaction;

async function prepareAndCheck(account: Account, transaction: GenericTransaction) {
  const prepared = await genericPrepareTransaction("bitcoin", "local")(account, transaction);
  const status = await genericGetTransactionStatus("bitcoin", "local")(account, prepared);
  return { prepared, status };
}

describe("preparation of a send from an account keyed on an extended public key", () => {
  beforeAll(() =>
    registerCoinModules([
      {
        family: "bitcoin",
        supportedCoins: [],
        loadUtxoCoinModule: async () => coinModule,
      } as never,
    ]),
  );
  afterAll(() => resetCoinModulesForTests());
  beforeEach(() => {
    jest.clearAllMocks();
    listOperations.mockResolvedValue({ items: [] });
  });

  it("prices and validates a send on the unspent outputs of every address", async () => {
    const { prepared, status } = await prepareAndCheck(newAccount(), send);
    expect(prepared.fees?.toNumber()).toBe(10);
    expect(status.errors).toEqual({});
    expect(status.totalSpent.toNumber()).toBe(310);
    const [, intent] = validateIntent.mock.calls[0];
    expect(intent.data.candidates.map(({ path }) => path)).toEqual([
      "84'/0'/0'/0/0",
      "84'/0'/0'/0/1",
    ]);
    expect(intent).not.toHaveProperty("sequence");
    expect(listOperations).not.toHaveBeenCalled();
  });

  it("sends everything", async () => {
    const { prepared, status } = await prepareAndCheck(newAccount(), {
      ...send,
      useAllAmount: true,
    });
    expect(prepared.amount.toNumber()).toBe(990);
    expect(status.amount.toNumber()).toBe(990);
    const max = await genericEstimateMaxSpendable("bitcoin", "local")({ account: newAccount() });
    expect(max.toNumber()).toBe(990);
  });

  it("leaves out the outputs a pending send spends", async () => {
    const pending = {
      hash: "pending",
      type: "OUT",
      value: new BigNumber(310),
      fee: new BigNumber(10),
      senders: [],
      recipients: [],
      date: new Date(),
      extra: { inputs: ["first-0"], accountModule: { c: "#-OUT" } },
    };
    const account = newAccount({ pendingOperations: [pending] as never });
    const { status } = await prepareAndCheck(account, { ...send, amount: new BigNumber(500) });
    expect(status.errors).toHaveProperty("amount");
  });

  it("reads the account first when it holds no module state", async () => {
    const { status } = await prepareAndCheck(newAccount({ accountModule: undefined }), send);
    expect(listOperations).toHaveBeenCalled();
    expect(status.errors).toHaveProperty("amount");
  });

  it("fails when that first read fails", async () => {
    listOperations.mockRejectedValue(new Error("offline"));
    await expect(prepareAndCheck(newAccount({ accountModule: undefined }), send)).rejects.toThrow(
      "offline",
    );
  });
});
