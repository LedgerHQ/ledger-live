import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { AlgorandContext } from "@ledgerhq/coin-algorand/config";
import {
  AlgoTransactionType,
  getAccount,
  getAccountTransactions,
} from "@ledgerhq/coin-algorand/network";
import type { Account, TokenAccount } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { ASA_ID, asaToken } from "./__mocks__/asa.mock";
import { createLocalAlgorandApi } from "./coinModuleApi";
import { getCoinModuleApi } from "../../bridge/generic-coin-framework/api";
import { buildSubAccounts } from "../../bridge/generic-coin-framework/buildSubAccounts";
import { genericPrepareTransaction } from "../../bridge/generic-coin-framework/prepareTransaction";
import type {
  GenericTransaction,
  OperationCommon,
} from "../../bridge/generic-coin-framework/types";
import { adaptCoreOperationToLiveOperation } from "../../bridge/generic-coin-framework/utils";

jest.mock("@ledgerhq/coin-algorand/network", () => ({
  ...jest.requireActual("@ledgerhq/coin-algorand/network"),
  getAccount: jest.fn(),
  getAccountTransactions: jest.fn(),
}));
jest.mock("../../bridge/generic-coin-framework/api", () => ({ getCoinModuleApi: jest.fn() }));

const SENDER = "SENDER_ADDRESS";
const RECIPIENT = "RECIPIENT_ADDRESS";

const context = {
  config: async () => ({ node: "https://node.test", indexer: "https://indexer.test" }),
  logger: jest.fn(),
} as unknown as AlgorandContext;

const asaSubAccount = {
  type: "TokenAccount",
  id: "algorand-account+asa",
  token: asaToken,
  spendableBalance: new BigNumber(500),
} as TokenAccount;

const account = {
  id: "algorand-account",
  currency: getCryptoCurrencyById("algorand"),
  freshAddress: SENDER,
  xpub: "",
  subAccounts: [asaSubAccount],
  pendingOperations: [],
} as unknown as Account;

const incomingAsaTransfer = {
  id: "TX_ASA",
  rootId: "TX_ASA",
  type: AlgoTransactionType.ASSET_TRANSFER,
  senderAddress: RECIPIENT,
  feesPayer: RECIPIENT,
  fee: new BigNumber(1000),
  round: 1000,
  timestamp: "1700000000",
  note: "",
  senderRewards: new BigNumber(0),
  recipientRewards: new BigNumber(0),
  closeRewards: undefined,
  closeAmount: undefined,
  details: {
    assetAmount: new BigNumber(500),
    assetSenderAddress: undefined,
    assetRecipientAddress: SENDER,
    assetId: ASA_ID,
    assetCloseToAddress: undefined,
    assetCloseAmount: undefined,
  },
};

describe("Algorand ASA on the generic adapter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("sends an ASA as an ASA owned by the sender", async () => {
    const estimateFees = jest.fn().mockResolvedValue({ value: 1000n });
    jest.mocked(getCoinModuleApi).mockResolvedValue({
      estimateFees,
      craftTransactionData: jest.fn(),
    } as unknown as Awaited<ReturnType<typeof getCoinModuleApi>>);

    const transaction = {
      family: "algorand",
      mode: "send",
      amount: new BigNumber(100),
      recipient: RECIPIENT,
      fees: null,
      subAccountId: asaSubAccount.id,
    } as GenericTransaction;
    await genericPrepareTransaction("algorand", "local")(account, transaction);

    expect(estimateFees).toHaveBeenCalledTimes(1);
    expect(estimateFees).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        asset: { type: "asa", assetReference: ASA_ID, assetOwner: SENDER },
      }),
      expect.anything(),
    );
  });

  it("builds the ASA sub-account from its balance and its history", async () => {
    jest.mocked(getAccount).mockResolvedValue({
      address: SENDER,
      round: 1000,
      balance: new BigNumber(1_000_000),
      pendingRewards: new BigNumber(0),
      assets: [{ assetId: ASA_ID, balance: new BigNumber(500) }],
    });
    jest.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [incomingAsaTransfer],
      nextToken: undefined,
    });

    const api = createLocalAlgorandApi("algorand");
    const balances = await api.getBalance(context, SENDER);
    const page = await api.listOperations(context, SENDER, { minHeight: 0, order: "desc" });
    const operations = page.items.map(operation => {
      return adaptCoreOperationToLiveOperation(account.id, operation);
    }) as OperationCommon[];

    const subAccounts = await buildSubAccounts({
      accountId: account.id,
      allTokenAssetsBalances: balances.filter(balance => balance.asset.type !== "native"),
      syncConfig: { paginationConfig: {} },
      operations,
      getTokenFromAsset: async () => asaToken,
    });

    expect(subAccounts).toEqual([
      expect.objectContaining({ balance: new BigNumber(500), operationsCount: 1 }),
    ]);
  });
});
