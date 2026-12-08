import {
  AmountRequired,
  InvalidAddress,
  InvalidAddressBecauseDestinationIsAlsoSource,
  NotEnoughBalance,
  RecipientRequired,
} from "@ledgerhq/ledger-wallet-framework/errors";
import { isTokenAccount } from "@ledgerhq/ledger-wallet-framework/account/index";
import { AccountBridge } from "@ledgerhq/types-live";
import { fromNano } from "@ton/core";
import BigNumber from "bignumber.js";
import type { TonCoinConfig, TonContext } from "./config";
import {
  TonCommentInvalid,
  TonExcessFee,
  TonMinimumRequired,
  TonNotEnoughBalanceInParentAccount,
} from "./errors";
import { validateMemo } from "./logic/validateMemo";
import { getJettonTransferMaxFee, getMinimumRequiredBalance } from "./tuning";
import { TonAccount, Transaction, TransactionStatus } from "./types";
import { addressesAreEqual, findSubAccountById, isAddressValid } from "./utils";

type ValidatedTransactionFields = "recipient" | "sender" | "amount" | "transaction";
type ValidationIssues = Partial<Record<ValidatedTransactionFields, Error>>;

/**
 * Validate an address for account transaction
 */
const validateRecipient = (account: TonAccount, tx: Transaction): Array<ValidationIssues> => {
  const errors: ValidationIssues = {};

  if (tx.recipient) {
    // Check if recipient is matching the format of account valid eth address or not
    const isRecipientValidate = isAddressValid(tx.recipient);

    if (!isRecipientValidate) {
      errors.recipient = new InvalidAddress("", {
        currencyName: account.currency.name,
      });
    }
    if (addressesAreEqual(account.freshAddress, tx.recipient)) {
      errors.recipient = new InvalidAddressBecauseDestinationIsAlsoSource("", {
        currencyName: account.currency.name,
      });
    }
  } else {
    errors.recipient = new RecipientRequired(); // ""
  }

  return [errors];
};

/**
 * Validate the sender address for account transaction
 */
const validateSender = (account: TonAccount): Array<ValidationIssues> => {
  const errors: ValidationIssues = {};

  // Check if sender is matching the format of account valid ton address or not
  const isSenderValidate = isAddressValid(account.freshAddress);

  if (!isSenderValidate) {
    errors.sender = new InvalidAddress("", {
      currencyName: account.currency.name,
    });
  }

  return [errors];
};

const validateAmount = (
  config: TonCoinConfig,
  account: TonAccount,
  transaction: Transaction,
  totalSpent: BigNumber,
): Array<ValidationIssues> => {
  const errors: ValidationIssues = {};
  const warnings: ValidationIssues = {};

  const subAccount = findSubAccountById(account, transaction.subAccountId ?? "");
  const tokenTransfer = Boolean(subAccount && isTokenAccount(subAccount));

  // if no amount or 0
  if (!transaction.amount || transaction.amount.isZero()) {
    errors.amount = new AmountRequired(); // "Amount required"
  } else if (
    totalSpent.isGreaterThan(
      tokenTransfer && subAccount ? subAccount?.spendableBalance : account.balance,
    )
  ) {
    // if not enough to make the transaction
    errors.amount = new NotEnoughBalance(); // "Sorry, insufficient funds"
  }

  if (tokenTransfer) {
    const maxFee = getJettonTransferMaxFee(config);
    const feeAmount = { amount: fromNano(maxFee) };
    if (account.balance.isLessThan(maxFee.toString())) {
      errors.amount = new TonNotEnoughBalanceInParentAccount("", feeAmount);
    }
    warnings.amount = new TonExcessFee("", feeAmount);
  } else if (!errors.amount) {
    const minimum = getMinimumRequiredBalance(config);
    if (account.balance.isLessThan(minimum.toString())) {
      errors.amount = new TonMinimumRequired("", { amount: fromNano(minimum) });
    }
  }

  return [errors, warnings];
};

export const makeGetTransactionStatus =
  (
    context: TonContext,
  ): AccountBridge<Transaction, TonAccount, TransactionStatus>["getTransactionStatus"] =>
  async (account: TonAccount, transaction: Transaction): Promise<TransactionStatus> => {
    const config = await context.config(account.currency.id);
    const subAccount = findSubAccountById(account, transaction.subAccountId ?? "");
    const tokenTransfer = Boolean(subAccount && isTokenAccount(subAccount));
    const totalSpent = tokenTransfer
      ? transaction.amount
      : transaction.amount.plus(transaction.fees);

    // Recipient related errors and warnings
    const [recipientErr] = validateRecipient(account, transaction);
    // Sender related errors and warnings
    const [senderErr] = validateSender(account);
    // Amount related errors and warnings
    const [amountErr, amountWarn] = validateAmount(config, account, transaction, totalSpent);

    const errors: ValidationIssues = {
      ...recipientErr,
      ...senderErr,
      ...amountErr,
    };

    if (!validateMemo(transaction.comment)) {
      errors.transaction = new TonCommentInvalid();
    }

    const warnings: ValidationIssues = {
      ...amountWarn,
    };

    return {
      amount: transaction.amount,
      errors,
      warnings,
      estimatedFees: transaction.fees,
      totalSpent,
    };
  };
