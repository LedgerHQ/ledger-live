import BigNumber from "bignumber.js";
import {
  NotEnoughBalance,
  RecipientRequired,
  InvalidAddress,
} from "@ledgerhq/ledger-wallet-framework/errors";
import type { Account, AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import {
  getSerializedAddressParameters,
  updateTransaction,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import {
  scanAccounts,
  signOperation,
  signRawOperation,
  broadcast,
  sync,
  isInvalidRecipient,
  makeAccountBridgeReceive,
} from "../../../bridge/mockHelpers";
import { getMainAccount } from "../../../account";
import { validateAddress } from "../../../bridge/validateAddress";
import { HEDERA_DUMMY_ADDRESS, HEDERA_TRANSACTION_MODES } from "../constants";
import type { Transaction } from "../types";

const receive = makeAccountBridgeReceive();

const ESTIMATED_FEES = new BigNumber(100000);

const createTransaction = (): Transaction => ({
  family: "hedera",
  mode: HEDERA_TRANSACTION_MODES.Send,
  amount: new BigNumber(0),
  recipient: "",
  useAllAmount: false,
});

const prepareTransaction = async (_account: Account, transaction: Transaction) => transaction;

const estimateMaxSpendable: AccountBridge<Transaction>["estimateMaxSpendable"] = ({
  account,
  parentAccount,
}) => {
  const mainAccount = getMainAccount(account, parentAccount);
  return Promise.resolve(BigNumber.max(0, mainAccount.spendableBalance.minus(ESTIMATED_FEES)));
};

const getTransactionStatus = (account: Account, transaction: Transaction) => {
  const errors: Record<string, Error> = {};
  const useAllAmount = !!transaction.useAllAmount;
  const totalSpent = useAllAmount
    ? account.balance
    : new BigNumber(transaction.amount).plus(ESTIMATED_FEES);
  const amount = useAllAmount
    ? account.balance.minus(ESTIMATED_FEES)
    : new BigNumber(transaction.amount);

  if (totalSpent.gt(account.balance)) errors.amount = new NotEnoughBalance();
  if (!transaction.recipient) errors.recipient = new RecipientRequired();
  else if (isInvalidRecipient(transaction.recipient)) errors.recipient = new InvalidAddress();

  return Promise.resolve({
    errors,
    warnings: {},
    estimatedFees: ESTIMATED_FEES,
    amount,
    totalSpent,
  });
};

const accountBridge: AccountBridge<Transaction> = {
  estimateMaxSpendable,
  createTransaction,
  updateTransaction,
  getTransactionStatus,
  prepareTransaction,
  sync,
  receive,
  signOperation,
  signRawOperation,
  broadcast,
  getSerializedAddressParameters,
  validateAddress,
  getEstimationRecipient: () => HEDERA_DUMMY_ADDRESS,
};

const currencyBridge: CurrencyBridge = {
  scanAccounts,
  preload: async () => ({}),
  hydrate: () => {},
};

export default { currencyBridge, accountBridge };
