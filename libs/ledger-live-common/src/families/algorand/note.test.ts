import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { AlgorandContext } from "@ledgerhq/coin-algorand/config";
import { AlgoTransactionType, getAccountTransactions } from "@ledgerhq/coin-algorand/network";
import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { applyMemoToTransaction } from "../../bridge/descriptor/send/memo";
import type { GenericTransaction } from "../../bridge/generic-coin-framework/types";
import {
  adaptCoreOperationToLiveOperation,
  transactionToIntent,
} from "../../bridge/generic-coin-framework/utils";
import { computeIntentType } from "./bridge/api";
import { createLocalAlgorandApi } from "./coinModuleApi";

jest.mock("@ledgerhq/coin-algorand/network", () => ({
  ...jest.requireActual("@ledgerhq/coin-algorand/network"),
  getAccountTransactions: jest.fn(),
}));

const SENDER = "SENDER_ADDRESS";
const RECIPIENT = "RECIPIENT_ADDRESS";

const account = {
  id: "js:2:algorand:SENDER_ADDRESS:",
  freshAddress: SENDER,
  currency: getCryptoCurrencyById("algorand"),
} as Account;

const context = {
  config: async () => ({ node: "https://node.test", indexer: "https://indexer.test" }),
  logger: jest.fn(),
} as unknown as AlgorandContext;

const send: GenericTransaction = {
  family: "algorand",
  mode: "send",
  amount: new BigNumber(1000),
  recipient: RECIPIENT,
};

const paymentWithNote = {
  id: "TX_NOTE",
  rootId: "TX_NOTE",
  type: AlgoTransactionType.PAYMENT,
  senderAddress: SENDER,
  feesPayer: SENDER,
  fee: new BigNumber(1000),
  round: 1000,
  timestamp: "1700000000",
  note: "aGVsbG8=",
  senderRewards: new BigNumber(0),
  recipientRewards: new BigNumber(0),
  closeRewards: undefined,
  closeAmount: undefined,
  details: {
    amount: new BigNumber(1000),
    recipientAddress: RECIPIENT,
    closeToAddress: undefined,
    closeAmount: undefined,
  },
};

describe("the Algorand note through the generic coin framework", () => {
  it("drops the note typed in the send flow from the intent (LIVE-35921)", () => {
    const patch = applyMemoToTransaction("algorand", "hello", undefined, send);

    const intent = transactionToIntent(account, { ...send, ...patch }, computeIntentType);

    expect(intent.memo).toEqual({ type: "none" });
  });

  it("stores the note of a synced operation as an object, not as text (LIVE-35921)", async () => {
    jest.mocked(getAccountTransactions).mockResolvedValue({
      transactions: [paymentWithNote],
      nextToken: undefined,
    });

    const api = createLocalAlgorandApi("algorand");
    const { items } = await api.listOperations(context, SENDER, { minHeight: 0, order: "desc" });
    const operations = items.map(item => adaptCoreOperationToLiveOperation(account.id, item));

    expect(operations).toEqual([
      expect.objectContaining({
        extra: expect.objectContaining({
          memo: { type: "string", kind: "note", value: "aGVsbG8=" },
        }),
      }),
    ]);
  });
});
