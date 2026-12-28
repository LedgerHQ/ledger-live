import type BigNumber from "bignumber.js";
import type { Observable } from "rxjs";
import type { PcztTransaction } from "../types/signer";

export type SyncShieldedArgs = {
  startBlockHeight: number;
  viewingKey: string;
  maxBatchSize: number;
  /** Hex-encoded nullifiers of unspent notes from previous syncs. */
  knownNullifiers?: string[];
};

/**
 * Public surface shared by the two native-engine clients
 * ({@link ./ZCash.ZCash} -- in-process, and
 * {@link ./ZCashIPC.ZCashIPC} -- Electron renderer bridge).
 *
 * Both implementations MUST stay signature-compatible so the renderer bundle
 * can alias one to the other. Declaring `implements ZCashClient` on each class
 * lets the compiler enforce that symmetry -- if a method is added or renamed on
 * one side without the other, `tsc` fails.
 */
export interface ZCashClient {
  readonly grpcUrl: string;
  readonly network: string;
  /** Blocks per shielded scan chunk this engine asks for when the coin config sets none. */
  readonly shieldedBatchSize?: number;
  getChainTip(): Promise<number>;
  /** @param timestamp - Unix timestamp in **seconds** (not milliseconds). */
  findBlockHeight(timestamp: number): Promise<number>;
  estimatedSyncTime(totalBlocks: number): Promise<(processedBlocks: number) => SyncEstimatedTime>;
  syncShielded(args: SyncShieldedArgs): Observable<ShieldedSyncResult>;
  buildTransaction?(args: Omit<BuildTransactionArgs, "requestId">): Promise<BuildTransactionResult>;
  buildIronwoodTransaction?(
    args: Omit<BuildIronwoodTransactionArgs, "requestId">,
  ): Promise<BuildIronwoodTransactionResult>;
  finalizeTransaction?(
    args: Omit<FinalizeTransactionArgs, "requestId">,
  ): Promise<FinalizeTransactionResult>;
  broadcastTransaction?(grpcUrl: string, txHex: string): Promise<string>;
  /**
   * What each transaction actually did, read from its raw bytes rather than
   * from what an explorer can see of it. Results come back in request order.
   *
   * `ufvk` unlocks the shielded payees; without it only fees are recovered.
   */
  transactionDetails?(
    requests: TransactionDetailsRequest[],
    ufvk?: string,
  ): Promise<TransactionDetailsResult[]>;
  deriveShieldedAddress(ufvk: string): Promise<string>;
}

/** Common constructor args shared by both ZCash client factories. */
export type ZCashClientArgs = {
  grpcUrl: string;
  network?: string;
};

export type ZcashSyncState = "disabled" | "ready" | "running" | "stopped" | "complete" | "outdated";

/** Orchard spending fields shared across note types. */
type SpendingFields = {
  nullifier?: string; // 64-char hex (32 bytes)
  rho?: string; // 64-char hex (32 bytes)
  rseed?: string; // 64-char hex (32 bytes)
  cmx?: string; // 64-char hex (32 bytes)
  position?: string; // decimal string (avoids f64 precision loss)
  recipient?: string; // 86-char hex (43 bytes)
};

export type DecryptedOutputRaw = SpendingFields & {
  memo: string;
  transfer_type: string;
  amount: string; // zatoshis
  is_spent?: boolean;
};

export type DecryptedOutput = SpendingFields & {
  memo: string;
  transfer_type: string;
  amount: BigNumber; // zatoshis
  isSpent?: boolean;
};

/** An unspent Orchard note eligible for spending (all spending fields required). */
export type SpendableNote = Required<SpendingFields> & {
  txid: string;
  outputIndex: number;
  amount: BigNumber;
};

export type DecryptedTransaction = {
  orchard_outputs: DecryptedOutput[];
  sapling_outputs: DecryptedOutput[];
  ironwood_outputs?: DecryptedOutput[];
};

export type ShieldedTransaction = {
  id: string;
  hex: string;
  blockHeight: number;
  blockHash: string;
  timestamp: number;
  fee: BigNumber; // zatoshis
  /**
   * Sum of the transparent outputs, in zatoshis. Carries the value of a
   * shielded→transparent send, which leaves no decrypted note behind to account
   * for it. Absent for transactions scanned before the scanner reported it.
   */
  transparentOut?: BigNumber;
  /**
   * Whether the transaction spends transparent inputs, in which case those
   * inputs — rather than the shielded pools — may be paying `transparentOut`.
   * Absent for transactions scanned before the scanner reported it (see
   * `transparentOut`) — treated as unset rather than `false` by every reader
   * of this field, never coerced.
   */
  hasTransparentInputs?: boolean;
  decryptedData?: DecryptedTransaction;
};

export type ZcashPrivateInfo = {
  saplingBalance: BigNumber;
  orchardBalance: BigNumber;
  ironwoodBalance: BigNumber;
  syncState: ZcashSyncState;
  progress: number;
  estimatedTimeRemaining: SyncEstimatedTime;
  ufvk: string | null;
  birthday: string | null;
  shieldedAddress: string | null;
  lastSyncTimestamp: number | null;
  lastProcessedBlock: number | null;
  transactions: ShieldedTransaction[];
  /**
   * Set when the shielded leg degraded to `syncState: "stopped"` because it
   * failed or timed out, rather than because the user asked it to stop — the
   * two are otherwise indistinguishable in `syncState` alone.
   */
  lastSyncError?: string | null;
};

export type ZcashPrivateInfoRaw = {
  orchardBalance: string;
  saplingBalance: string;
  ironwoodBalance: string;
  syncState: string;
  progress: number;
  estimatedTimeRemaining: SyncEstimatedTime;
  ufvk: string | null;
  birthday: string | null;
  shieldedAddress: string | null;
  lastSyncTimestamp: number | null;
  lastProcessedBlock: number | null;
  transactions: ShieldedTransactionRaw[];
  lastSyncError?: string | null;
};

export type ShieldedTransactionRaw = {
  id: string;
  hex: string;
  blockHeight: number;
  blockHash: string;
  timestamp: number;
  fee: string; // zatoshis
  /** Absent on accounts persisted before the scanner reported the transparent bundle. */
  transparentOut?: string; // zatoshis
  hasTransparentInputs?: boolean;
  decryptedData?: {
    orchard_outputs: DecryptedOutputRaw[];
    sapling_outputs: DecryptedOutputRaw[];
    ironwood_outputs?: DecryptedOutputRaw[];
  };
};

export type ShieldedSyncResult = {
  processedBlocks: number;
  remainingBlocks: number;
  lastProcessedBlock?: number;
  transactions: ShieldedTransaction[];
  /** Nullifiers from previous syncs that were spent in this range (for incremental sync). */
  spentKnownNullifiers?: string[];
};

/**
 * IPC-safe variant of {@link ShieldedSyncResult}.
 *
 * `BigNumber` does not survive `structuredClone` (used by Electron IPC and
 * UtilityProcess `parentPort.postMessage`), so the native engine emits this
 * raw shape; the renderer client rehydrates it into {@link ShieldedSyncResult}
 * with real `BigNumber` instances.
 */
export type ShieldedSyncResultRaw = {
  processedBlocks: number;
  remainingBlocks: number;
  lastProcessedBlock?: number;
  transactions: ShieldedTransactionRaw[];
  spentKnownNullifiers?: string[];
};

export type SyncEstimatedTime = {
  hours: number;
  minutes: number;
};

export const ZCASH_SHIELDED_TX_IN_TYPES = [
  "SHIELDED_TX_SAPLING_IN",
  "SHIELDED_TX_ORCHARD_IN",
  "SHIELDED_TX_IRONWOOD_IN",
];

export const ZCASH_SHIELDED_TX_OUT_TYPES = [
  "SHIELDED_TX_SAPLING_OUT",
  "SHIELDED_TX_ORCHARD_OUT",
  "SHIELDED_TX_IRONWOOD_OUT",
];

export const ZCASH_SHIELDED_TX_TYPES = [
  ...ZCASH_SHIELDED_TX_IN_TYPES,
  ...ZCASH_SHIELDED_TX_OUT_TYPES,
  "SHIELDED_TX_INTERNAL",
];

// ── IPC-safe signing types ──────────────────────────────────────────────
//
// All fields are structuredClone-safe: string amounts, hex-encoded bytes,
// primitive numbers. No BigNumber, no Buffer subclasses, no functions.
// PcztTransaction carries Uint8Array and bigint -- both are structuredClone-safe.

export type BuildTransactionArgs = {
  requestId: string;
  grpcUrl: string;
  /**
   * Unified full viewing key of the account. Required by every flow carrying a
   * shielded bundle; absent for a transparent send, which reads no shielded key
   * material and identifies its account with `transparentAccountPubkey`
   * instead -- exactly so that spending public funds never needs the UFVK
   * export flow (a device confirmation) to have been run.
   */
  ufvk?: string;
  /**
   * 130-char hex (65 bytes: 32-byte chain code + 33-byte compressed pubkey) of
   * the account-level transparent pubkey at `m/44'/133'/account'` -- the payload
   * of the account xpub (see `signer/xpub.ts`). The builder derives the internal
   * change address from it and verifies each transparent input's signing path
   * against it.
   */
  transparentAccountPubkey?: string;
  network?: string;
  seedFingerprint: string;
  accountIndex: number;
  feeZat: string;
  spends: Array<{
    recipient: string;
    valueZat: string;
    rho: string;
    rseed: string;
    cmx: string;
    position: string;
  }>;
  transparentInputs: Array<{
    txid: string;
    vout: number;
    scriptPubKey: string;
    valueZat: string;
    pubkey: string;
    derivationScope: number;
    addressIndex: number;
  }>;
  outputs: Array<{ address: string; valueZat: string; memo?: string; account?: number }>;
  anchorHeight?: number;
  /** From this height, the builder uses the NU8 consensus branch id in place of its own. */
  nu8ActivationHeight?: number;
};

export type BuildTransactionResult = {
  /** Hex-encoded canonical PCZT bytes -- passed unchanged to finalizeTransaction. */
  pcztHex: string;
  /**
   * Adapter-applied output of parsePczt(); ready for signPcztTransaction.
   * parsePczt runs in the UtilityProcess (engine.ts) so Uint8Array + bigint
   * values are structuredClone-safe across the IPC boundary.
   */
  pcztTransaction: PcztTransaction;
  feeZat: string;
  anchorHeight: number;
  nActionsOrchard: number;
  nTransparentInputs: number;
  nTransparentOutputs: number;
};

export type FinalizeTransactionArgs = {
  requestId: string;
  /** Hex-encoded canonical PCZT bytes from buildTransaction -- passed unchanged. */
  pczt: string;
  /** One 128-hex-char RedPallas spendAuthSig per real Orchard spend, in PCZT-action order. */
  orchardSignatures: string[];
  /** One DER-hex secp256k1 signature per transparent input (empty for pure Orchard/Ironwood). */
  transparentSignatures: string[];
  /** One 128-hex-char RedPallas spendAuthSig per real Ironwood spend, in PCZT-action order.
   *  Absent or empty for V5 (Orchard-only) transactions. */
  ironwoodSignatures?: string[];
};

export type FinalizeTransactionResult = {
  /** Hex-encoded signed transaction bytes, ready for broadcast. V5 for an
   *  Orchard/transparent send, V6 for an Ironwood (NU6.3) one. */
  txHex: string;
  /** 64-char hex txid, big-endian display order (matches ShieldedTransaction.txid). */
  txid: string;
};

export type BuildIronwoodTransactionArgs = {
  requestId: string;
  grpcUrl: string;
  ufvk: string;
  network?: string;
  seedFingerprint: string;
  accountIndex: number;
  feeZat: string;
  spends: Array<{
    recipient: string;
    valueZat: string;
    rho: string;
    rseed: string;
    cmx: string;
    position: string;
  }>;
  transparentInputs: BuildTransactionArgs["transparentInputs"];
  outputs: BuildTransactionArgs["outputs"];
  anchorHeight?: number;
  nu8ActivationHeight?: number;
};

export type BuildIronwoodTransactionResult = {
  /** Hex-encoded canonical PCZT bytes — passed unchanged to finalizeTransaction. */
  pcztHex: string;
  /**
   * Adapter-applied output of parsePczt(); ready for signPcztTransaction.
   * parsePczt runs in the UtilityProcess (engine.ts) so Uint8Array + bigint
   * values are structuredClone-safe across the IPC boundary.
   */
  pcztTransaction: PcztTransaction;
  feeZat: string;
  anchorHeight: number;
  nActionsIronwood: number;
  nTransparentInputs: number;
  nTransparentOutputs: number;
};

export type BroadcastTransactionArgs = {
  requestId: string;
  grpcUrl: string;
  txHex: string;
};

/** Value of a transparent output being spent, needed to price its transaction. */
export type TransparentPrevout = {
  /** Txid of the transaction that created the output, big-endian display order. */
  txid: string;
  index: number;
  /** Zatoshis, as a decimal string. */
  value: string;
};

export type TransactionDetailsRequest = {
  txid: string;
  /** Block containing the transaction — selects the consensus branch to parse against. */
  height: number;
  /** Every transparent input of the transaction. An incomplete set yields a `null` fee. */
  prevouts: TransparentPrevout[];
};

export type TransactionDetailsResult = {
  txid: string;
  /** Zatoshis as a decimal string, or `null` when the fee could not be established. */
  fee: string | null;
  /** Addresses paid by shielded outputs of ours. Empty without a viewing key. */
  payees: string[];
};

export type TransactionDetailsArgs = {
  requestId: string;
  grpcUrl: string;
  network: string;
  requests: TransactionDetailsRequest[];
  ufvk?: string;
};
