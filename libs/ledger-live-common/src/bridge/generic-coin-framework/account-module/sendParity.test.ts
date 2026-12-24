import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  Balance,
  FeeEstimation,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/types";
import type { Account, Operation, TokenAccount } from "@ledgerhq/types-live";
import { genericEstimateMaxSpendable } from "../estimateMaxSpendable";
import { genericGetTransactionStatus } from "../getTransactionStatus";
import { genericPrepareTransaction } from "../prepareTransaction";
import type { GenericTransaction } from "../types";
import { getAccountModule } from "./host";

let mockListed = false;
jest.mock("./config", () => ({ isListedAccountModuleCurrency: () => mockListed }));
jest.mock("./host", () => {
  const host = jest.requireActual("./host");
  return { ...host, getAccountModule: jest.fn(host.getAccountModule) };
});
jest.mock("../../../config", () => ({ getCurrencyConfiguration: () => ({ chainId: 1 }) }));
jest.mock("../api/context", () => ({ buildContext: () => ({ config: async () => ({}) }) }));

const mockCoinModule = {
  craftTransactionData: jest.fn((_: unknown, intent: TransactionIntent) => ({
    type: "calldata",
    value: `${intent.recipient}:${intent.amount}`,
  })),
  estimateFees: jest.fn(),
  validateIntent: jest.fn(),
  getBalance: jest.fn(),
  getNextSequence: jest.fn(),
};
jest.mock("../api", () => ({ getCoinModuleApi: async () => mockCoinModule }));

const mockBridgeApi: Record<string, unknown> = {};
jest.mock("../bridge", () => ({ getBridgeApi: async () => mockBridgeApi }));

const ME = "0x1111111111111111111111111111111111111111";
const OTHER = "0x2222222222222222222222222222222222222222";
const USDT = "0x3333333333333333333333333333333333333333";
const FEE = 5n;

const spendableOf = (balances: Balance[], intent: TransactionIntent) =>
  balances
    .filter(({ asset }) => asset.type === intent.asset.type)
    .reduce((sum, { value, locked }) => sum + value - (locked ?? 0n), 0n);

async function validate(
  _: unknown,
  intent: TransactionIntent,
  balances: Balance[],
  { customFees }: { customFees: FeeEstimation },
) {
  const isNative = intent.asset.type === "native";
  const available = spendableOf(balances, intent);
  const fee = isNative ? customFees.value : 0n;
  const amount = intent.useAllAmount ? available - fee : intent.amount;
  return {
    errors: amount + fee > available ? { amount: new Error("NotEnoughBalance") } : {},
    warnings: {},
    estimatedFees: customFees.value,
    amount,
    totalSpent: amount + fee,
  };
}

function pendingSend(accountId: string, value: number, fee: number): Operation {
  return {
    id: `${accountId}-pending`,
    hash: "pending",
    type: "OUT",
    accountId,
    value: new BigNumber(value),
    fee: new BigNumber(fee),
    senders: [ME],
    recipients: [OTHER],
    date: new Date(),
    extra: {},
  } as unknown as Operation;
}

function newAccount(pendingOperations: Operation[] = [], pendingTokenOperations: Operation[] = []) {
  const tokenAccount = {
    type: "TokenAccount",
    id: "account+usdt",
    parentId: "account",
    token: { id: "ethereum/erc20/usdt", contractAddress: USDT, tokenType: "erc20" },
    balance: new BigNumber(400),
    spendableBalance: new BigNumber(400),
    operations: [],
    pendingOperations: pendingTokenOperations,
  } as unknown as TokenAccount;
  return {
    type: "Account",
    id: "account",
    currency: getCryptoCurrencyById("ethereum"),
    index: 0,
    freshAddress: ME,
    freshAddressPath: "44'/60'/0'/0/0",
    balance: new BigNumber(1_000),
    spendableBalance: new BigNumber(900),
    operations: [],
    pendingOperations,
    subAccounts: [tokenAccount],
  } as unknown as Account;
}

const nativeSend = {
  family: "evm",
  mode: "send",
  recipient: OTHER,
  amount: new BigNumber(100),
} as GenericTransaction;
const tokenSend = { ...nativeSend, subAccountId: "account+usdt" };

async function bothPaths<T>(run: () => Promise<T>): Promise<[T, T]> {
  mockListed = false;
  const viaCoinModule = await run();
  mockListed = true;
  return [viaCoinModule, await run()];
}

async function prepareAndCheck(account: Account, transaction: GenericTransaction) {
  const prepared = await genericPrepareTransaction("evm", "local")(account, transaction);
  const status = await genericGetTransactionStatus("evm", "local")(account, prepared);
  return { prepared, status };
}

describe("send of a listed currency, compared with the coin module path", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    for (const key of Object.keys(mockBridgeApi)) delete mockBridgeApi[key];
    mockBridgeApi.getAssetFromToken = () => ({
      type: "erc20",
      assetReference: USDT,
      assetOwner: ME,
    });
    mockCoinModule.estimateFees.mockResolvedValue({ value: FEE, parameters: { gasLimit: 21n } });
    mockCoinModule.validateIntent.mockImplementation(validate);
  });

  const nativePending = [pendingSend("account", 200, 5)];
  const tokenPending = [pendingSend("account+usdt", 150, 5)];

  it.each([
    ["a native send", newAccount(), nativeSend],
    ["a native send-max", newAccount(), { ...nativeSend, useAllAmount: true }],
    [
      "a native send-max after a pending send",
      newAccount(nativePending),
      { ...nativeSend, useAllAmount: true },
    ],
    [
      "a native send above what a pending send leaves",
      newAccount(nativePending),
      { ...nativeSend, amount: new BigNumber(800) },
    ],
    ["a token send", newAccount(), tokenSend],
    ["a token send-max", newAccount(), { ...tokenSend, useAllAmount: true }],
    [
      "a token send-max after a pending send",
      newAccount([], tokenPending),
      { ...tokenSend, useAllAmount: true },
    ],
    [
      "a custom fee",
      newAccount(),
      { ...nativeSend, customFees: { parameters: { fees: new BigNumber(9) } } },
    ],
    ["a sponsored fee", newAccount(), { ...nativeSend, sponsored: true }],
    ["a memo", newAccount(), { ...nativeSend, memoType: "text", memoValue: "hello" }],
    ["a nonce", newAccount(), { ...nativeSend, nonce: new BigNumber(12) }],
  ])("prepares and validates %s alike", async (_, account, transaction) => {
    const [viaCoinModule, viaAccountModule] = await bothPaths(() =>
      prepareAndCheck(account, transaction as GenericTransaction),
    );
    expect(viaAccountModule).toEqual(viaCoinModule);
    expect(getAccountModule).toHaveBeenCalled();
  });

  it("gives the coin module the same intent, balances and fee parameters", async () => {
    await bothPaths(() =>
      prepareAndCheck(newAccount(nativePending, tokenPending), {
        ...tokenSend,
        nonce: new BigNumber(12),
        maxFeePerGas: new BigNumber(7),
      } as GenericTransaction),
    );
    for (const { mock } of [mockCoinModule.estimateFees, mockCoinModule.validateIntent]) {
      const [viaCoinModule, viaAccountModule] = mock.calls;
      expect(viaAccountModule.slice(1)).toEqual(viaCoinModule.slice(1));
    }
  });

  it.each([
    ["without a pending send", newAccount(), 895],
    ["with a pending send", newAccount(nativePending), 690],
  ])("estimates the same max spendable %s", async (_, account, expected) => {
    const max = await bothPaths(() =>
      genericEstimateMaxSpendable("evm", "local")({ account, transaction: nativeSend }),
    );
    expect(max.map(value => value.toNumber())).toEqual([expected, expected]);
  });

  it.each([false, true])(
    "leaves staked funds out of a send-max (stakes counted in the native balance: %s)",
    async partitionsNativeBalance => {
      mockBridgeApi.partitionsNativeBalance = partitionsNativeBalance;
      const account = {
        ...newAccount(),
        spendableBalance: new BigNumber(300),
        stakingResources: {
          delegations: [{ validatorAddress: OTHER, amount: new BigNumber(700), status: "active" }],
          unbondings: [],
        },
      } as unknown as Account;
      const max = await bothPaths(() =>
        genericEstimateMaxSpendable("evm", "local")({ account, transaction: nativeSend }),
      );
      expect(max.map(value => value.toNumber())).toEqual([295, 295]);
      const amounts = mockCoinModule.estimateFees.mock.calls.map(([, { amount }]) => amount);
      expect(amounts).toEqual([300n, 300n]);
    },
  );

  it("reports a refused estimation alike", async () => {
    mockBridgeApi.validatesRefusedEstimation = true;
    mockCoinModule.estimateFees.mockRejectedValue(new Error("refused"));
    const account = newAccount();
    const [viaCoinModule, viaAccountModule] = await bothPaths(async () => ({
      prepared: await genericPrepareTransaction("evm", "local")(account, nativeSend),
      max: await genericEstimateMaxSpendable("evm", "local")({ account }),
    }));
    expect(viaAccountModule).toEqual(viaCoinModule);
    expect(viaAccountModule.prepared.feesEstimationFailed).toBe(true);
    expect(viaAccountModule.max.toNumber()).toBe(0);
  });

  it("uses the data a family builds for its intents", async () => {
    mockBridgeApi.buildIntentData = () => ({ type: "family" });
    await bothPaths(() => prepareAndCheck(newAccount(), nativeSend));
    for (const [, intent] of mockCoinModule.estimateFees.mock.calls) {
      expect(intent.data).toEqual({ type: "family" });
    }
    expect(mockCoinModule.craftTransactionData).not.toHaveBeenCalled();
  });

  it("reads nothing from the network and leaves the account as it was", async () => {
    const account = { ...newAccount(nativePending), accountModule: { state: undefined } };
    const before = structuredClone(account.accountModule);
    mockListed = true;
    await prepareAndCheck(account, nativeSend);
    expect(mockCoinModule.getBalance).not.toHaveBeenCalled();
    expect(account.accountModule).toEqual(before);
  });

  it("creates no account module for an unlisted currency", async () => {
    mockListed = false;
    await prepareAndCheck(newAccount(), nativeSend);
    await genericEstimateMaxSpendable("evm", "local")({ account: newAccount() });
    expect(getAccountModule).not.toHaveBeenCalled();
  });
});
