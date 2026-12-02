import { log } from "@ledgerhq/logs";
import { InvalidTransactionError } from "@ledgerhq/ledger-wallet-framework/errors";
import type { ZcashContext } from "../config";
import { ZCASH_LOG_TYPE, sanitizeEndpointForLog, zainoEndpoint } from "../constants";
import { getZCashClient } from "./utils/engineClient";
import { fetchUtxoTx } from "../network/explorer";
import { transparentOutpoints } from "./utils/transparentInputs";

/**
 * The transparent outpoints a signed transaction spends, and the source that
 * knows whether they are still unspent.
 *
 * Passed in rather than resolved here because only the caller has them: the
 * outpoints come from the operation the signing produced, and the explorer from
 * the account's wallet-btc handle -- both `bridge/` material, which `logic/`
 * must not reach into. A caller holding a bare transaction hex (the headless
 * api) has nothing to check with: recovering the prevouts would mean decoding
 * the V5 bytes, which only the native engine can do.
 */
export type TransparentInputs = {
  inputRefs: { hash: string; outputIndex: number }[];
  fetchUtxoTx: (
    hash: string,
  ) => Promise<{ outputs: { output_index: number; spent_at_height?: number | null }[] }>;
};

/**
 * Refuses a transaction whose transparent inputs are already confirmed-spent.
 *
 * Nothing else catches this: the signed V5 transaction goes out over gRPC, and
 * the wallet's own view of its UTXOs can be stale -- a spend made from another
 * device, or a previous attempt that landed after this one was built. The
 * explorer is the only source that knows.
 *
 * A transaction whose source cannot be fetched is refused too: the value spent
 * is unverifiable, and submitting on a failed lookup is the outcome this guard
 * exists to prevent.
 */
export async function assertTransparentInputsUnspent({
  inputRefs,
  fetchUtxoTx,
}: TransparentInputs): Promise<void> {
  const uniqueHashes = new Set(inputRefs.map(r => r.hash));

  for (const txHash of uniqueHashes) {
    const tx = await fetchUtxoTx(txHash).catch(() => {
      // Any fetchUtxoTx failure lands here, not just a genuine "not found"
      // (a network error or timeout looks the same) -- the message reflects
      // that broader failure mode rather than asserting a specific cause.
      log(ZCASH_LOG_TYPE, "broadcast guard: failed to fetch source transaction", {
        hash: txHash,
      });
      throw new InvalidTransactionError("tx not found");
    });

    for (const ref of inputRefs.filter(r => r.hash === txHash)) {
      const output = tx.outputs.find(o => o.output_index === ref.outputIndex);
      if (output && typeof output.spent_at_height === "number" && output.spent_at_height > 0) {
        log(ZCASH_LOG_TYPE, "broadcast guard: refusing already-spent transparent input", {
          hash: ref.hash,
          outputIndex: ref.outputIndex,
        });
        throw new InvalidTransactionError("utxos already spent");
      }
    }
  }
}

/**
 * Broadcasts a signed V5 transaction over the Zaino gRPC endpoint. Every Zcash
 * send (including t→t) goes through this path -- coin-zcash never falls back to
 * the standard explorer broadcast.
 *
 * `transparentInputs` enables the double-spend guard above; a transaction that
 * spends no transparent outpoint (fully shielded) has nothing to guard.
 */
export async function submitTransaction(
  context: ZcashContext,
  currencyId: string,
  txHex: string,
  transparentInputs?: TransparentInputs,
): Promise<string> {
  if (transparentInputs && transparentInputs.inputRefs.length > 0) {
    await assertTransparentInputsUnspent(transparentInputs);
  }

  const { zaino } = await context.config(currencyId);
  const endpoint = zainoEndpoint(zaino.url, currencyId);
  const { grpcUrl } = endpoint;
  const client = await getZCashClient(endpoint);

  if (!client.broadcastTransaction) {
    throw new Error("Shielded Zcash transactions are not supported in this environment");
  }

  // The endpoint comes from a remote coin config (or a custom or local node),
  // so nothing guarantees it never carries userinfo or a token in its query
  // string. Everywhere it's logged or attached to error context
  // (which can reach Datadog), use the sanitized form; only the actual client
  // call gets the real URL.
  const sanitizedEndpoint = sanitizeEndpointForLog(grpcUrl);
  const sizeBytes = txHex.length / 2;
  log(ZCASH_LOG_TYPE, "broadcasting transaction", { endpoint: sanitizedEndpoint, sizeBytes });
  const startedAt = Date.now();

  try {
    const txid = await client.broadcastTransaction(grpcUrl, txHex);
    log(ZCASH_LOG_TYPE, "broadcast succeeded", {
      endpoint: sanitizedEndpoint,
      txid,
      durationMs: Date.now() - startedAt,
    });
    return txid;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log(ZCASH_LOG_TYPE, "broadcast failed", {
      endpoint: sanitizedEndpoint,
      durationMs: Date.now() - startedAt,
      // The reason is the most actionable field in an exported log, so it is
      // kept -- but the remote endpoint controls this string, so any hex run
      // long enough to be the transaction or a digest of it is stripped first.
      // 64 is the threshold because a digest is 32 bytes, and the transaction
      // may only ever appear by size.
      error: message.replace(/[0-9a-f]{64,}/gi, "[hex redacted]"),
    });
    // Re-attach `endpoint` here, on the renderer side: any own property set by
    // main-host.ts's rejectOneShot is lost crossing Electron's ipcMain.handle /
    // ipcRenderer.invoke boundary, which serializes a rejection to a plain
    // string (error.toString()) and reconstructs a brand-new Error from it.
    // This is the last hop before extractErrorContext reads the error, so it's
    // the only place that can still make `endpoint` visible to it.
    throw error instanceof Error
      ? Object.assign(error, { endpoint: sanitizedEndpoint })
      : Object.assign(new Error(String(error)), { endpoint: sanitizedEndpoint });
  }
}

/**
 * `CoinModuleApi.broadcast`: submits a signed transaction after the same
 * double-spend guard the bridge runs. The bridge reads the outpoints off the
 * operation its signing produced; here they are read from the transaction bytes
 * (`transparentInputs.ts`), and checked against the configured explorer.
 */
export async function broadcast(
  context: ZcashContext,
  currencyId: string,
  txHex: string,
): Promise<string> {
  const inputRefs = transparentOutpoints(txHex);
  if (inputRefs.length === 0) return submitTransaction(context, currencyId, txHex);
  const config = await context.config(currencyId);
  return submitTransaction(context, currencyId, txHex, {
    inputRefs,
    fetchUtxoTx: hash => fetchUtxoTx(config, currencyId, hash),
  });
}
