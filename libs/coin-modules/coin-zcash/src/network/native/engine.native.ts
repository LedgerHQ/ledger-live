import { log } from "@ledgerhq/logs";
import type {
  ZcashShieldedNote,
  ZcashShieldedTransaction,
} from "@ledgerhq/zcash-utils-react-native";
import { ZCASH_LOG_TYPE, sanitizeEndpointForLog } from "../../constants";
import { ZcashEngineUnavailable } from "../../types/errors";
import type {
  DecryptedOutputRaw,
  ShieldedSyncResultRaw,
  ShieldedTransactionRaw,
  TransactionDetailsRequest,
  TransactionDetailsResult,
} from "../types";
import type { StartSyncJobArgs } from "../engine";
import { loadZcashNativeEngine, type ZcashNativeEngine } from "./engineLoader";

type ActiveScan = { cancel: () => void };

type ScannedChunk = {
  blocksScanned: number;
  transactions: ZcashShieldedTransaction[];
  spentKnownNullifiers: string[];
};

const ENGINE_UNAVAILABLE_CODE = "ZCASH_FFI_UNAVAILABLE";
const ENGINE_CANCELLED_CODE = "ZCASH_FFI_CANCELLED";
const MAX_SCAN_RETRIES = 3;
const EMPTY_CHUNK: ScannedChunk = { blocksScanned: 0, transactions: [], spentKnownNullifiers: [] };

const hasCode = (error: unknown, code: string): boolean =>
  typeof error === "object" && error !== null && (error as { code?: unknown }).code === code;

async function withEngine<T>(call: (engine: ZcashNativeEngine) => Promise<T>): Promise<T> {
  const loading = loadZcashNativeEngine();
  if (!loading) throw new ZcashEngineUnavailable();
  try {
    return await call(await loading);
  } catch (error) {
    if (hasCode(error, ENGINE_UNAVAILABLE_CODE)) throw new ZcashEngineUnavailable();
    throw error;
  }
}

function toEngineNetwork(network: string): "mainnet" | "testnet" {
  if (network === "mainnet" || network === "testnet") return network;
  throw new Error(`Unsupported Zcash network: ${network}`);
}

export function validateStartSyncArgs(args: {
  startBlockHeight: number;
  maxBatchSize: number;
}): string | null {
  if (args.startBlockHeight < 0) return "error: invalid negative arg startBlockHeight";
  if (args.maxBatchSize <= 0) return "error: invalid negative or zero arg maxBatchSize";
  return null;
}

export const getChainTipJob = (grpcUrl: string): Promise<number> =>
  withEngine(engine => engine.chainTip(grpcUrl));

export const findBlockHeightJob = (grpcUrl: string, timestamp: number): Promise<number> =>
  withEngine(engine => engine.findBlockHeight(grpcUrl, timestamp));

export const deriveShieldedAddress = (ufvk: string): Promise<string> =>
  withEngine(engine => engine.deriveOrchardAddress(ufvk));

export const transactionDetailsJob = (
  grpcUrl: string,
  requests: TransactionDetailsRequest[],
  network: string,
  ufvk?: string,
): Promise<TransactionDetailsResult[]> =>
  withEngine(async engine => {
    const results = await engine.transactionDetails(
      grpcUrl,
      requests,
      toEngineNetwork(network),
      ufvk,
    );
    return results.map(({ txid, fee, payees }) => ({ txid, fee: fee ?? null, payees }));
  });

function toDecryptedOutputRaw(note: ZcashShieldedNote): DecryptedOutputRaw {
  return {
    amount: String(note.amount),
    memo: note.memo,
    transfer_type: note.transferType,
    ...(note.nullifier !== undefined && { nullifier: note.nullifier }),
    ...(note.rho !== undefined && { rho: note.rho }),
    ...(note.rseed !== undefined && { rseed: note.rseed }),
    ...(note.cmx !== undefined && { cmx: note.cmx }),
    ...(note.position !== undefined && { position: note.position }),
    ...(note.recipient !== undefined && { recipient: note.recipient }),
    ...(note.isSpent !== undefined && { is_spent: note.isSpent }),
  };
}

function toShieldedTransactionRaw(tx: ZcashShieldedTransaction): ShieldedTransactionRaw {
  return {
    id: tx.txid,
    hex: tx.hex,
    blockHeight: tx.blockHeight,
    blockHash: tx.blockHash,
    timestamp: tx.blockTime,
    fee: String(tx.fee),
    transparentOut: String(tx.transparentOut),
    hasTransparentInputs: tx.hasTransparentInputs,
    decryptedData: {
      orchard_outputs: tx.orchardNotes.map(toDecryptedOutputRaw),
      sapling_outputs: tx.saplingNotes.map(note => ({
        amount: String(note.amount),
        memo: note.memo,
        transfer_type: note.transferType,
      })),
      ...(tx.ironwoodNotes.length > 0 && {
        ironwood_outputs: tx.ironwoodNotes.map(toDecryptedOutputRaw),
      }),
    },
  };
}

function collectSpendableNullifiers(notes: ZcashShieldedNote[], target: Set<string>): void {
  for (const note of notes) {
    if (note.nullifier && note.transferType !== "outgoing") target.add(note.nullifier);
  }
}

async function scanChunk(
  args: {
    grpcUrl: string;
    network: "mainnet" | "testnet";
    viewingKey: string;
    startHeight: number;
    endHeight: number;
    knownNullifiers: string[];
  },
  isCancelled: () => boolean,
  onActiveScan?: (scan: ActiveScan | null) => void,
): Promise<ScannedChunk> {
  const { knownNullifiers, ...scanParams } = args;
  const engine = await withEngine(async loaded => loaded);
  const handle = await withEngine(() =>
    engine.syncStart({
      ...scanParams,
      orchardOnly: false,
      maxRetries: MAX_SCAN_RETRIES,
      ...(knownNullifiers.length > 0 && { knownNullifiers }),
    }),
  );
  onActiveScan?.({ cancel: () => engine.syncCancel(handle) });

  try {
    if (isCancelled()) return EMPTY_CHUNK;
    const { transactions, stats } = await withEngine(() => engine.syncFinish(handle));
    return {
      blocksScanned: stats.blocksScanned,
      transactions,
      spentKnownNullifiers: stats.spentKnownNullifiers ?? [],
    };
  } catch (error) {
    if (isCancelled() && hasCode(error, ENGINE_CANCELLED_CODE)) return EMPTY_CHUNK;
    throw error;
  } finally {
    onActiveScan?.(null);
    engine.syncFree(handle);
  }
}

export async function startSyncJob(
  args: StartSyncJobArgs,
  onChunk: (chunk: ShieldedSyncResultRaw) => void,
  hooks: {
    isCancelled: () => boolean;
    onActiveStream?: (stream: ActiveScan | null) => void;
  },
): Promise<void> {
  const { grpcUrl, viewingKey, startBlockHeight, maxBatchSize, knownNullifiers } = args;
  const { isCancelled, onActiveStream } = hooks;
  const network = toEngineNetwork(args.network);

  if (isCancelled()) return;
  const endHeight = await getChainTipJob(grpcUrl);

  log(ZCASH_LOG_TYPE, "syncShielded start", {
    grpcUrl: sanitizeEndpointForLog(grpcUrl),
    network,
    startBlockHeight,
    endHeight,
    maxBatchSize,
  });

  if (startBlockHeight > endHeight) {
    onChunk({
      processedBlocks: 0,
      remainingBlocks: 0,
      lastProcessedBlock: startBlockHeight - 1,
      transactions: [],
    });
    return;
  }

  const allTransactions: ShieldedTransactionRaw[] = [];
  const allSpentKnownNullifiers: string[] = [];
  const accumulatedNullifiers = new Set(knownNullifiers ?? []);
  let processedBlocks = 0;
  let chunkStart = startBlockHeight;

  while (chunkStart <= endHeight) {
    if (isCancelled()) break;

    const chunkEnd = Math.min(chunkStart + maxBatchSize - 1, endHeight);
    const { blocksScanned, transactions, spentKnownNullifiers } = await scanChunk(
      {
        grpcUrl,
        network,
        viewingKey,
        startHeight: chunkStart,
        endHeight: chunkEnd,
        knownNullifiers: [...accumulatedNullifiers],
      },
      isCancelled,
      onActiveStream,
    );

    if (isCancelled()) break;

    processedBlocks += blocksScanned;
    for (const tx of transactions) {
      allTransactions.push(toShieldedTransactionRaw(tx));
      collectSpendableNullifiers(tx.orchardNotes, accumulatedNullifiers);
      collectSpendableNullifiers(tx.ironwoodNotes, accumulatedNullifiers);
    }
    allSpentKnownNullifiers.push(...spentKnownNullifiers);

    onChunk({
      processedBlocks,
      remainingBlocks: endHeight - chunkEnd,
      lastProcessedBlock: chunkEnd,
      transactions: [...allTransactions],
      ...(allSpentKnownNullifiers.length > 0 && {
        spentKnownNullifiers: [...allSpentKnownNullifiers],
      }),
    });

    chunkStart = chunkEnd + 1;
  }

  log(ZCASH_LOG_TYPE, "syncShielded complete", {
    totalBlocksScanned: processedBlocks,
    totalTransactions: allTransactions.length,
  });
}
