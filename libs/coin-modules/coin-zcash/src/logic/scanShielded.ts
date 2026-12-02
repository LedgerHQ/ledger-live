import type { ZcashContext } from "../config";
import { zainoEndpoint } from "../constants";
import type { ShieldedSyncResult, ShieldedTransaction } from "../network/types";
import { getZCashClient } from "./utils/engineClient";
import type { ZcashNoteData } from "./utils/intent";

export type ShieldedNote<NoteData = ZcashNoteData> = {
  spendId: string;
  txid: string;
  outputIndex: number;
  value: string;
  pool: string;
  blockHeight: number;
  spent: boolean;
  memo?: string;
  data: NoteData;
};

export type ShieldedScannedOperation = {
  txid: string;
  type: "IN" | "OUT";
  blockHeight: number;
  blockHash: string;
  timestamp: number;
  value: string;
  fee: string;
  pool: string;
  memo?: string;
};

export type ScanShieldedRequest = {
  viewingKey: string;
  startBlockHeight: number;
  maxBatchSize?: number;
  knownSpendIds?: string[];
  signal?: AbortSignal;
};

export type ShieldedSyncChunk<NoteData = ZcashNoteData> = {
  processedBlocks: number;
  remainingBlocks: number;
  lastProcessedBlock?: number;
  notes: ShieldedNote<NoteData>[];
  operations: ShieldedScannedOperation[];
  spentIds?: string[];
};

function projectTx(tx: ShieldedTransaction): {
  notes: ShieldedNote<ZcashNoteData>[];
  operation: ShieldedScannedOperation;
} {
  const decrypted = tx.decryptedData;
  const notes: ShieldedNote<ZcashNoteData>[] = [];
  const pools: Array<
    ["ironwood" | "orchard" | "sapling", NonNullable<typeof decrypted>["orchard_outputs"]]
  > = decrypted
    ? [
        ["ironwood", decrypted.ironwood_outputs ?? []],
        ["orchard", decrypted.orchard_outputs ?? []],
        ["sapling", decrypted.sapling_outputs ?? []],
      ]
    : [];

  let totalValue = 0n;
  let isOut = false;
  let memo: string | undefined;
  let opPool = "ironwood";

  for (const [pool, outputs] of pools) {
    if (outputs.length > 0) opPool = pool;
    outputs.forEach((out, outputIndex) => {
      const valueStr = out.amount.toFixed(0);
      totalValue += BigInt(valueStr);
      if (out.transfer_type.endsWith("_OUT")) isOut = true;
      if (!memo && out.memo) memo = out.memo;

      if (!out.nullifier || !out.rho || !out.rseed || !out.cmx || !out.position || !out.recipient) {
        return;
      }
      notes.push({
        spendId: out.nullifier,
        txid: tx.id,
        outputIndex,
        value: valueStr,
        pool,
        blockHeight: tx.blockHeight,
        spent: Boolean(out.isSpent),
        ...(out.memo ? { memo: out.memo } : {}),
        data: {
          rho: out.rho,
          rseed: out.rseed,
          cmx: out.cmx,
          position: out.position,
          recipient: out.recipient,
        },
      });
    });
  }

  const operation: ShieldedScannedOperation = {
    txid: tx.id,
    type: isOut ? "OUT" : "IN",
    blockHeight: tx.blockHeight,
    blockHash: tx.blockHash,
    timestamp: tx.timestamp,
    value: totalValue.toString(),
    fee: tx.fee.toFixed(0),
    pool: opPool,
    ...(memo ? { memo } : {}),
  };

  return { notes, operation };
}

function toShieldedSyncChunk(chunk: ShieldedSyncResult): ShieldedSyncChunk<ZcashNoteData> {
  const notes: ShieldedNote<ZcashNoteData>[] = [];
  const operations: ShieldedScannedOperation[] = [];

  for (const tx of chunk.transactions) {
    const projected = projectTx(tx);
    notes.push(...projected.notes);
    operations.push(projected.operation);
  }

  return {
    processedBlocks: chunk.processedBlocks,
    remainingBlocks: chunk.remainingBlocks,
    ...(chunk.lastProcessedBlock === undefined
      ? {}
      : { lastProcessedBlock: chunk.lastProcessedBlock }),
    notes,
    operations,
    ...(chunk.spentKnownNullifiers ? { spentIds: chunk.spentKnownNullifiers } : {}),
  };
}

/**
 * Streams shielded scan chunks from the configured native engine (in-process
 * or Electron UtilityProcess IPC via `getZCashClient`), projecting each batch
 * into the chain-agnostic `ShieldedSyncChunk` contract (`ShieldedPrimitives.scanShielded`).
 */
export async function* scanShielded(
  context: ZcashContext,
  currencyId: string,
  request: ScanShieldedRequest,
): AsyncGenerator<ShieldedSyncChunk<ZcashNoteData>> {
  if (request.signal?.aborted) return;

  const { zaino } = await context.config(currencyId);
  const client = await getZCashClient(zainoEndpoint(zaino.url, currencyId));
  const maxBatchSize = request.maxBatchSize ?? zaino.batchSize ?? 10_000;

  const queue: ShieldedSyncResult[] = [];
  let done = false;
  let failure: unknown = undefined;
  let wake: (() => void) | null = null;

  const notify = () => {
    const fn = wake;
    wake = null;
    fn?.();
  };

  const subscription = client
    .syncShielded({
      startBlockHeight: request.startBlockHeight,
      viewingKey: request.viewingKey,
      maxBatchSize,
      ...(request.knownSpendIds ? { knownNullifiers: request.knownSpendIds } : {}),
    })
    .subscribe({
      next: chunk => {
        queue.push(chunk);
        notify();
      },
      error: err => {
        failure = err;
        done = true;
        notify();
      },
      complete: () => {
        done = true;
        notify();
      },
    });

  const onAbort = () => {
    subscription.unsubscribe();
    done = true;
    notify();
  };

  request.signal?.addEventListener("abort", onAbort, { once: true });

  try {
    while (true) {
      while (queue.length > 0) {
        if (request.signal?.aborted) return;
        const item = queue.shift();
        if (item !== undefined) yield toShieldedSyncChunk(item);
      }
      if (failure !== undefined) throw failure;
      if (done || request.signal?.aborted) return;
      await new Promise<void>(resolve => {
        wake = resolve;
      });
    }
  } finally {
    request.signal?.removeEventListener("abort", onAbort);
    subscription.unsubscribe();
  }
}

export async function deriveShieldedAddress(
  context: ZcashContext,
  currencyId: string,
  viewingKey: string,
): Promise<string> {
  const { zaino } = await context.config(currencyId);
  const client = await getZCashClient(zainoEndpoint(zaino.url, currencyId));
  return client.deriveShieldedAddress(viewingKey);
}
