import type {
  Account,
  AccountRaw,
  Operation,
  OperationExtra,
  OperationExtraRaw,
  OperationRaw,
  TransactionCommon,
  TransactionCommonRaw,
  TransactionStatusCommon,
  TransactionStatusCommonRaw,
} from "@ledgerhq/types-live";
import type BigNumber from "bignumber.js";
import type { AlgorandOperationMode } from "./model";

export type AlgorandTransaction = TransactionCommon & {
  family: "algorand";
  mode: AlgorandOperationMode;
  fees: BigNumber | null | undefined;
  memo: string | null | undefined;
  memoType?: string | null;
  memoValue?: string | null;
  nonce?: BigNumber | null;
  assetReference?: string;
  assetOwner?: string;
};

export type AlgorandTransactionRaw = TransactionCommonRaw & {
  family: "algorand";
  mode: AlgorandOperationMode;
  fees: string | null | undefined;
  memo: string | null | undefined;
  memoType?: string | null;
  memoValue?: string | null;
  nonce?: string | null;
  assetReference?: string;
  assetOwner?: string;
};

export type TransactionStatus = TransactionStatusCommon;
export type TransactionStatusRaw = TransactionStatusCommonRaw;
export type Transaction = AlgorandTransaction;
export type TransactionRaw = AlgorandTransactionRaw;

export type AlgorandOperation = Operation<AlgorandOperationExtra>;
export type AlgorandOperationRaw = OperationRaw<AlgorandOperationExtraRaw>;

export type AlgorandOperationExtra = {
  rewards?: BigNumber | undefined;
  memo?: string | undefined;
  assetId?: string | undefined;
};

export function isAlgorandOperationExtra(op: OperationExtra): op is AlgorandOperationExtra {
  return (
    op !== null && typeof op === "object" && ("rewards" in op || "memo" in op || "assetId" in op)
  );
}

export type AlgorandOperationExtraRaw = {
  rewards?: string | undefined;
  memo?: string | undefined;
  assetId?: string | undefined;
};

export function isAlgorandOperationExtraRaw(
  op: OperationExtraRaw,
): op is AlgorandOperationExtraRaw {
  return (
    op !== null && typeof op === "object" && ("rewards" in op || "memo" in op || "assetId" in op)
  );
}

export type AlgorandAccount = Account;

export type AlgorandAccountRaw = AccountRaw;
