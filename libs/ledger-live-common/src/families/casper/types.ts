// Encapsulate for LLD & LLM
export * from "@ledgerhq/coin-casper/types";

import type {
  Account,
  Operation,
  TransactionCommon,
  TransactionCommonRaw,
  TransactionStatusCommon,
  TransactionStatusCommonRaw,
} from "@ledgerhq/types-live";
import type BigNumber from "bignumber.js";

type FamilyType = "casper";

export type CasperAccount = Account;

export type Transaction = TransactionCommon & {
  family: FamilyType;
  fees: BigNumber | null;
  transferId?: string;
  // Mirrors GenericTransaction.memoType/memoValue — required by genericSignOperation.
  memoType?: string | null;
  memoValue?: string | null;
  // Generic bridge fields preserved for serialization round-trip.
  mode?: string;
  nonce?: BigNumber | null;
};

export type CasperOperation = Operation<CasperOperationExtra>;

interface CasperOperationExtra {
  transferId?: string;
}

export type TransactionRaw = TransactionCommonRaw & {
  family: FamilyType;
  transferId?: string;
  fees: string | null;
  memoType?: string | null;
  memoValue?: string | null;
  mode?: string;
  nonce?: string | null;
};

export type TransactionStatus = TransactionStatusCommon;

export type TransactionStatusRaw = TransactionStatusCommonRaw;

export type CasperSignature = {
  errorMessage: string;
  returnCode: number;
  signatureRS: Buffer;
  signatureRSV: Buffer;
  signature_compact: Uint8Array;
};

export type CasperGetAddrResponse = {
  errorMessage: string;
  returnCode: number;
  publicKey: Buffer;
  /** Algorithm-tagged hex. Empty on device apps that only return the public key. */
  Address: string;
};

export interface CasperSigner {
  showAddressAndPubKey(path: string): Promise<CasperGetAddrResponse>;
  getAddressAndPubKey(path: string): Promise<CasperGetAddrResponse>;
  sign(path: string, message: Buffer): Promise<CasperSignature>;
}
