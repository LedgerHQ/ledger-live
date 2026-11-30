import { ierc20ABI } from "@celo/abis";
import { findSubAccountById } from "@ledgerhq/ledger-wallet-framework/account/index";
import { AccountBridge } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { encodeFunctionData, isAddress } from "viem";
import type { CeloCoinConfig, CeloContext } from "../config";
import { CeloAccount, Transaction } from "../types";
import getFeesForTransaction from "./getFeesForTransaction";
import { isSameTokenAsFee } from "./utils";

const prepareTransactionWith = async (
  config: CeloCoinConfig,
  account: CeloAccount,
  transaction: Transaction,
): Promise<Transaction> => {
  if (transaction.recipient && !isAddress(transaction.recipient)) return transaction;

  if (["send", "vote"].includes(transaction.mode) && !transaction.recipient) return transaction;

  if (
    transaction.mode === "vote" &&
    !transaction.useAllAmount &&
    new BigNumber(transaction.amount).lte(0)
  )
    return transaction;

  const fees =
    transaction.feesStrategy === "custom" &&
    BigNumber.isBigNumber(transaction.fees) &&
    transaction.fees.gt(0)
      ? transaction.fees
      : await getFeesForTransaction({ config, account, transaction });

  const tokenAccount = findSubAccountById(account, transaction.subAccountId || "");
  const isTokenTransaction = tokenAccount?.type === "TokenAccount";

  const shouldSubtractFee = isSameTokenAsFee(
    isTokenTransaction,
    tokenAccount?.token?.contractAddress,
    transaction.feeCurrencyUnwrapped,
  );

  const amount =
    transaction.useAllAmount && isTokenTransaction && !shouldSubtractFee
      ? tokenAccount?.spendableBalance
      : transaction.amount;

  if (isTokenTransaction) {
    const data = encodeFunctionData({
      abi: ierc20ABI,
      functionName: "transfer",
      args: [transaction.recipient as `0x${string}`, BigInt(amount.toFixed())],
    });

    return {
      ...transaction,
      amount,
      fees,
      data: Buffer.from(data.slice(2), "hex"),
    };
  }

  return {
    ...transaction,
    amount,
    fees,
  };
};

export const makePrepareTransaction =
  (context: CeloContext): AccountBridge<Transaction, CeloAccount>["prepareTransaction"] =>
  async (account, transaction) =>
    prepareTransactionWith(await context.config(account.currency.id), account, transaction);
