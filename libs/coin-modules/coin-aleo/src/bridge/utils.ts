import BigNumber from "bignumber.js";
import { log } from "@ledgerhq/logs";
import type { TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { promiseAllBatched } from "@ledgerhq/coin-module-framework/promises";
import type { OperationType, AccountId } from "@ledgerhq/types-live";
import {
  parseTransactionFields,
  resolveStakingOperationType,
  resolveTransactionAmount,
  toBlockDate,
} from "../logic/utils";
import type {
  AleoOperation,
  AleoPrivateRecord,
  AleoPublicTransaction,
  AleoPublicTransactionDetailsResponse,
  EnrichedPrivateRecord,
} from "../types";

export const toBridgeOperation = (
  ledgerAccountId: AccountId,
  rawTx: AleoPublicTransaction,
  address: string,
  bondArguments?: { validator: string; amount: BigNumber },
): AleoOperation => {
  const amount = resolveTransactionAmount(rawTx);
  const { type, fee, blockHash, transactionType, date, hasFailed } = parseTransactionFields(
    rawTx,
    address,
  );
  const stakingType = resolveStakingOperationType(rawTx);
  const value = stakingType ? new BigNumber(fee) : amount;

  if (amount.isNaN() || amount.isNegative()) {
    log("aleo/toBridgeOperation", `Invalid raw transaction details for ${address}`, rawTx);
  }

  if (amount.isZero() && rawTx.function_id.includes("transfer")) {
    log("aleo/toBridgeOperation", `Zero value transaction for ${address}`, rawTx);
  }

  return {
    id: encodeOperationId(ledgerAccountId, rawTx.transaction_id, type),
    recipients: stakingType ? [] : [rawTx.recipient_address],
    senders: stakingType ? [] : [rawTx.sender_address],
    value,
    type,
    hasFailed,
    hash: rawTx.transaction_id,
    fee: new BigNumber(fee),
    blockHeight: rawTx.block_number,
    blockHash,
    accountId: ledgerAccountId,
    date,
    extra: {
      functionId: rawTx.function_id,
      transactionType,
      programId: rawTx.program_id,
      ...(bondArguments && {
        validator: bondArguments.validator,
        stakedAmount: bondArguments.amount,
      }),
      // unbond_public is the one staking call whose amount the indexer publishes.
      ...(stakingType === "UNBOND" && { stakedAmount: amount }),
    },
  };
};

export const toPrivateBridgeOperation = (
  ledgerAccountId: AccountId,
  enrichedRecord: EnrichedPrivateRecord,
  address: string,
): AleoOperation => {
  const transactionId = enrichedRecord.rawRecord.transaction_id.trim();
  const blockHeight = enrichedRecord.rawRecord.block_height;
  const timestamp = toBlockDate(enrichedRecord.rawRecord.block_timestamp);
  const type: OperationType = enrichedRecord.recipient === address ? "IN" : "OUT";

  return {
    id: encodeOperationId(ledgerAccountId, transactionId, type),
    senders: [enrichedRecord.sender],
    recipients: [enrichedRecord.recipient],
    value: enrichedRecord.value,
    type,
    hasFailed: false,
    hash: transactionId,
    fee: new BigNumber(enrichedRecord.details.fee_value),
    blockHeight,
    blockHash: enrichedRecord.details.block_hash,
    accountId: ledgerAccountId,
    date: timestamp,
    extra: {
      functionId: enrichedRecord.rawRecord.function_name,
      transactionType: "private",
    },
  };
};

export const toPrivateFeeBridgeOperation = (
  ledgerAccountId: AccountId,
  feeRecord: AleoPrivateRecord,
  details: AleoPublicTransactionDetailsResponse,
  address: string,
): AleoOperation => {
  const transactionId = feeRecord.transaction_id.trim();
  const fee = new BigNumber(details.fee_value);

  return {
    id: encodeOperationId(ledgerAccountId, transactionId, "FEES"),
    senders: [address],
    recipients: [],
    value: fee,
    type: "FEES",
    hasFailed: details.status !== "Accepted",
    hash: transactionId,
    fee,
    blockHeight: feeRecord.block_height,
    blockHash: details.block_hash,
    accountId: ledgerAccountId,
    date: toBlockDate(feeRecord.block_timestamp),
    extra: {
      functionId: feeRecord.function_name,
      transactionType: "private",
    },
  };
};

/** CAL lookup by Aleo program name (contract address). Missing programs are omitted. */
export async function getCalTokens({
  currencyId,
  programNames,
}: {
  currencyId: string;
  programNames: string[];
}): Promise<Map<string, TokenCurrency>> {
  const calTokens = new Map<string, TokenCurrency>();
  const uniqueProgramNames = [...new Set(programNames)];

  await promiseAllBatched(4, uniqueProgramNames, async programName => {
    const token = await getCryptoAssetsStore().findTokenByAddressInCurrency(
      programName,
      currencyId,
    );

    if (token) {
      calTokens.set(programName, token);
    }
  });

  return calTokens;
}
