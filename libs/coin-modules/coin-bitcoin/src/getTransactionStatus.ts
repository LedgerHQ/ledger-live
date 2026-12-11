import {
  AmountRequired,
  NotEnoughBalance,
  FeeNotLoaded,
  FeeTooHigh,
  FeeRequired,
} from "@ledgerhq/ledger-wallet-framework/errors";
import { DustLimit, OpReturnDataSizeLimit, TaprootNotActivated, FeeTooLow } from "./errors";
import BigNumber from "bignumber.js";
import type { Account } from "@ledgerhq/types-live";
import type {
  BitcoinAccount,
  BitcoinInput,
  BitcoinOutput,
  Transaction,
  TransactionStatus,
} from "./types";
import { calculateFees, validateRecipient, isTaprootRecipient } from "./cache";
import { OP_RETURN_DATA_SIZE_LIMIT } from "@ledgerhq/wallet-btc/crypto/base";
import cryptoFactory from "@ledgerhq/wallet-btc/crypto/factory";
import { computeDustAmount } from "@ledgerhq/wallet-btc/utils";
import { Currency } from "@ledgerhq/wallet-btc/index";
import { isAddressSanctioned } from "@ledgerhq/ledger-wallet-framework/sanction/index";
import { AddressesSanctionedError } from "@ledgerhq/ledger-wallet-framework/sanction/errors";
import type { BitcoinCoinConfig } from "./config";
import type { Logger } from "@ledgerhq/coin-module-framework/config";

export const MAX_BLOCK_HEIGHT_FOR_TAPROOT = 709632;

// Warn when the fees exceed 1/FEE_TOO_HIGH_RATIO of the amount sent.
const FEE_TOO_HIGH_RATIO = 10;

type ErrorMap = Record<string, Error>;

type FeeCalculation = {
  txInputs: BitcoinInput[];
  txOutputs: BitcoinOutput[];
  estimatedFees: BigNumber;
  txSize?: number;
};

async function validateRecipientAndChange(
  account: Account,
  transaction: Transaction,
  errors: ErrorMap,
  warnings: ErrorMap,
): Promise<void> {
  const { recipientError, recipientWarning, changeAddressError, changeAddressWarning } =
    await validateRecipient(account.currency, transaction.recipient, transaction?.changeAddress);

  if (recipientError) errors.recipient = recipientError;
  if (recipientWarning) warnings.recipient = recipientWarning;

  if (changeAddressError) errors.changeAddress = changeAddressError;
  if (changeAddressWarning) warnings.changeAddress = changeAddressWarning;
}

// Safeguard before Taproot activation
async function applyTaprootSafeguard(
  account: Account,
  transaction: Transaction,
  errors: ErrorMap,
): Promise<void> {
  const applies =
    transaction.recipient &&
    !errors.recipient &&
    !errors.changeAddress &&
    account.currency.id === "bitcoin" &&
    account.blockHeight <= MAX_BLOCK_HEIGHT_FOR_TAPROOT;
  if (!applies) return;

  const isTaproot = await isTaprootRecipient(account.currency, transaction.recipient);
  const changeAddressIsTaproot = transaction.changeAddress
    ? await isTaprootRecipient(account.currency, transaction.changeAddress)
    : false;

  if (isTaproot) errors.recipient = new TaprootNotActivated();
  if (changeAddressIsTaproot) errors.changeAddress = new TaprootNotActivated();
}

function getRelayFeePerByte(account: Account, transaction: Transaction): BigNumber | undefined {
  const networkRelayFee = transaction.networkInfo?.relayFeePerByte;
  if (networkRelayFee && networkRelayFee.gt(0)) return networkRelayFee;
  return account.currency.id === "bitcoin" ? new BigNumber(1) : undefined;
}

async function computeFees(
  config: BitcoinCoinConfig,
  logger: Logger,
  account: Account,
  transaction: Transaction,
  errors: ErrorMap,
): Promise<FeeCalculation> {
  const empty: FeeCalculation = {
    txInputs: [],
    txOutputs: [],
    estimatedFees: new BigNumber(0),
  };

  const relayFeePerByte = getRelayFeePerByte(account, transaction);

  if (!transaction.feePerByte) {
    errors.feePerByte = new FeeNotLoaded();
    return empty;
  }
  if (transaction.feePerByte.eq(0)) {
    errors.feePerByte = new FeeRequired();
    return empty;
  }
  if (relayFeePerByte && transaction.feePerByte.lt(relayFeePerByte)) {
    errors.feePerByte = new FeeTooLow();
    return empty;
  }
  if (!transaction.recipient || errors.recipient) {
    return empty;
  }

  try {
    const res = await calculateFees(config, logger, { account, transaction });
    return {
      txInputs: res.txInputs,
      txOutputs: res.txOutputs,
      estimatedFees: res.fees,
      ...(res.txSize === undefined ? {} : { txSize: res.txSize }),
    };
  } catch (error) {
    const err = error as Error;
    if (err.name === "NotEnoughBalance") errors.amount = err;
    else if (err.name === "DustLimit") errors.dustLimit = err;
    else if (err.name === "RbfBuildError") errors.replacement = err;
    else throw error;
    return empty;
  }
}

async function collectSanctionedInputs(
  account: Account,
  txInputs: BitcoinInput[],
): Promise<string[]> {
  const sanctionedAddresses: string[] = [];
  for (const input of txInputs) {
    if (input.address && (await isAddressSanctioned(account.currency, input.address))) {
      sanctionedAddresses.push(input.address);
    }
  }
  return sanctionedAddresses;
}

function checkDustLimit(
  account: Account,
  transaction: Transaction,
  amount: BigNumber,
  estimatedFees: BigNumber,
  builtTxSize: number | undefined,
  errors: ErrorMap,
): void {
  if (!transaction.feePerByte || !transaction.feePerByte.gt(0)) return;

  const txSize =
    builtTxSize ?? Math.ceil(estimatedFees.toNumber() / transaction.feePerByte.toNumber());
  const crypto = cryptoFactory(account.currency.id as Currency);
  const derivationMode = (account as BitcoinAccount).bitcoinResources?.walletAccount?.params
    .derivationMode;
  const dustAmount = computeDustAmount(crypto, txSize, {
    derivationMode,
    relayFeePerByteSatVb: transaction.networkInfo?.relayFeePerByte,
  });

  if (amount.gt(0) && amount.lt(dustAmount)) {
    errors.dustLimit = new DustLimit();
  }
}

export const getTransactionStatus = async (
  config: BitcoinCoinConfig,
  logger: Logger,
  account: Account,
  transaction: Transaction,
): Promise<TransactionStatus> => {
  const errors: ErrorMap = {};
  const warnings: ErrorMap = {};
  const useAllAmount = !!transaction.useAllAmount;

  await validateRecipientAndChange(account, transaction, errors, warnings);

  await applyTaprootSafeguard(account, transaction, errors);

  const { txInputs, txOutputs, estimatedFees, txSize } = await computeFees(
    config,
    logger,
    account,
    transaction,
    errors,
  );

  const sumOfInputs = txInputs.reduce((sum, input) => sum.plus(input.value ?? 0), new BigNumber(0));
  const sumOfChanges = txOutputs
    .filter(o => o.isChange)
    .reduce((sum, output) => sum.plus(output.value), new BigNumber(0));

  logger("bitcoin", `${txInputs.length} inputs, sum: ${sumOfInputs.toString()}`);
  const sanctionedAddresses = await collectSanctionedInputs(account, txInputs);
  if (sanctionedAddresses.length > 0) {
    errors.sender = new AddressesSanctionedError("AddressesSanctionedError", {
      addresses: sanctionedAddresses,
    });
  }
  logger("bitcoin", `${txOutputs.length} outputs, sum of changes: ${sumOfChanges.toString()}`);

  const totalSpent = sumOfInputs.minus(sumOfChanges);
  const amount = useAllAmount ? totalSpent.minus(estimatedFees) : transaction.amount;
  logger("bitcoin", `totalSpent ${totalSpent.toString()} amount ${amount.toString()}`);

  // For RBF cancel transactions, we're sending the same amount as the original tx but to ourselves (change address)
  // The recipient is the change address, so the external amount is effectively cancelled
  const isRbfCancel =
    transaction.replaceTxId && transaction.recipient === transaction.changeAddress;

  if (!errors.amount && !amount.gt(0) && !isRbfCancel) {
    errors.amount = useAllAmount ? new NotEnoughBalance() : new AmountRequired();
  }

  if (amount.gt(0) && estimatedFees.times(FEE_TOO_HIGH_RATIO).gt(amount)) {
    warnings.feeTooHigh = new FeeTooHigh();
  }

  const replacementTxSize = transaction.replaceTxId ? txSize : undefined;
  checkDustLimit(account, transaction, amount, estimatedFees, replacementTxSize, errors);

  const { opReturnData, changeAddress } = transaction;
  if (opReturnData && opReturnData.length > OP_RETURN_DATA_SIZE_LIMIT) {
    errors.opReturnSizeLimit = new OpReturnDataSizeLimit();
  }

  return {
    errors,
    warnings,
    estimatedFees,
    amount,
    opReturnData: opReturnData?.toString(),
    totalSpent,
    txInputs,
    txOutputs,
    changeAddress,
  };
};

export default getTransactionStatus;
