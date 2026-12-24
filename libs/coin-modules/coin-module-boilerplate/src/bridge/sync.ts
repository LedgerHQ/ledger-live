import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import { GetAccountShape, mergeOps } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { Operation, AccountId } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { type BoilerplateContext, DEFAULT_MAX_TX_QUERY, DEFAULT_MIN_RESERVE } from "../config";
import { getTransactions } from "../network/indexer";
import { getAccountInfo, getBlockHeight } from "../network/node";

import { BoilerplateOperation } from "../network/types";

const operationAdapter =
  (accountId: AccountId, address: string) =>
  ({
    meta: { delivered_amount },
    tx: { Fee, hash, inLedger, Account, Destination, Sequence },
  }: BoilerplateOperation) => {
    const type = Account === address ? "OUT" : "IN";
    let value =
      delivered_amount && typeof delivered_amount === "string"
        ? new BigNumber(delivered_amount)
        : new BigNumber(0);
    const feeValue = new BigNumber(Fee);

    if (type === "OUT") {
      if (!Number.isNaN(feeValue)) {
        value = value.plus(feeValue);
      }
    }

    const op: Operation = {
      id: encodeOperationId(accountId, hash, type),
      hash: hash,
      accountId,
      type,
      value,
      fee: feeValue,
      blockHash: null,
      blockHeight: inLedger,
      senders: [Account],
      recipients: [Destination],
      date: new Date(),
      transactionSequenceNumber: new BigNumber(Sequence),
      extra: {},
    };

    return op;
  };

const filterOperations = (
  transactions: BoilerplateOperation[],
  accountId: AccountId,
  address: string,
) => {
  return transactions
    .filter(
      ({ tx, meta }: BoilerplateOperation) =>
        tx.TransactionType === "Payment" && typeof meta.delivered_amount === "string",
    )
    .map(operationAdapter(accountId, address))
    .filter((op): op is Operation => Boolean(op));
};

export const makeGetAccountShape =
  (context: BoilerplateContext): GetAccountShape =>
  async info => {
    const config = await context.config();
    const { address, initialAccount, currency, derivationMode } = info;

    const accountId = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: currency.id,
      xpubOrAddress: address,
      derivationMode,
    });

    // blockheight retrieval
    const blockHeight = await getBlockHeight(config);

    // Account info retrieval + spendable balance calculation
    const accountInfo = await getAccountInfo(config, address);
    const balance = new BigNumber(accountInfo.account_data.Balance);
    const reserveMin = config.minReserve ?? DEFAULT_MIN_RESERVE;
    const spendableBalance = new BigNumber(accountInfo.account_data.Balance).minus(reserveMin);

    // Tx history fetching
    const oldOperations = initialAccount?.operations || [];
    const startAt = oldOperations.length ? (oldOperations[0].blockHeight || 0) + 1 : 0;
    const newTransactions = await getTransactions(config, address, {
      minHeight: startAt,
      limit: config.indexer.maxTxQuery ?? DEFAULT_MAX_TX_QUERY,
    });
    const newOperations = filterOperations(newTransactions, accountId, address);
    const operations = mergeOps(oldOperations, newOperations as Operation[]);

    // We return the new account shape
    const shape = {
      id: accountId,
      xpub: address,
      blockHeight,
      balance,
      spendableBalance,
      operations,
      operationsCount: operations.length,
    };

    return shape;
  };
