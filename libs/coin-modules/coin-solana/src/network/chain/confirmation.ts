import { signature as toSignature, type Signature, type TransactionError } from "@solana/kit";
import { stringifyJsonWithBigInts } from "@solana/rpc-spec-types";
import { NetworkError, SolanaTxConfirmationTimeout } from "../../errors";
import type { KitRpc, KitRpcSubscriptions } from "./kitRpc";

const DEFAULT_BLOCK_HEIGHT_POLL_INTERVAL_MS = 1000;
const UNKNOWN_BLOCK_HEIGHT = -1;

const LANDED_STATUSES: ReadonlySet<string> = new Set(["confirmed", "finalized"]);

type ConfirmationParams = {
  rpc: Pick<KitRpc, "getSignatureStatuses" | "getBlockHeight">;
  subscriptions: Pick<KitRpcSubscriptions, "signatureNotifications">;
  signature: string;
  lastValidBlockHeight: number;
  pollIntervalMs?: number;
};

type Confirmation = { err: TransactionError | null };

const never = () => new Promise<never>(() => {});

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

const readBlockHeight = async (rpc: ConfirmationParams["rpc"]) => {
  try {
    return Number(await rpc.getBlockHeight({ commitment: "confirmed" }).send());
  } catch {
    return UNKNOWN_BLOCK_HEIGHT;
  }
};

const readStatus = async (
  rpc: ConfirmationParams["rpc"],
  signature: Signature,
  searchTransactionHistory: boolean,
) => {
  const { value } = await rpc
    .getSignatureStatuses([signature], { searchTransactionHistory })
    .send();
  return value[0] ?? null;
};

const confirmationFromStatus = async (
  rpc: ConfirmationParams["rpc"],
  signature: Signature,
): Promise<Confirmation | null> => {
  try {
    const status = await readStatus(rpc, signature, false);
    if (status === null) return null;
    if (status.err) return { err: status.err };
    return LANDED_STATUSES.has(status.confirmationStatus ?? "") ? { err: null } : null;
  } catch {
    return null;
  }
};

const confirmationFromNetwork = async ({
  rpc,
  subscriptions,
  signature,
  abortSignal,
}: Pick<ConfirmationParams, "rpc" | "subscriptions"> & {
  signature: Signature;
  abortSignal: AbortSignal;
}): Promise<Confirmation> => {
  try {
    const notifications = await subscriptions
      .signatureNotifications(signature, { commitment: "confirmed" })
      .subscribe({ abortSignal });

    const fromNotification = (async () => {
      const iterator = notifications[Symbol.asyncIterator]();
      try {
        const next = await iterator.next();
        return next.done ? never() : { err: next.value.value.err };
      } catch {
        return never();
      } finally {
        await iterator.return?.();
      }
    })();
    const fromStatus = confirmationFromStatus(rpc, signature).then(found => found ?? never());

    return await Promise.race([fromNotification, fromStatus]);
  } catch {
    return never();
  }
};

const hasLandedSuccessfully = async (rpc: ConfirmationParams["rpc"], signature: Signature) => {
  try {
    const status = await readStatus(rpc, signature, true);
    return (
      status !== null && status.err === null && LANDED_STATUSES.has(status.confirmationStatus ?? "")
    );
  } catch {
    return false;
  }
};

const failure = (signature: string, err: unknown) =>
  new NetworkError(`Transaction ${signature} failed: ${stringifyJsonWithBigInts(err)}`, { err });

export async function waitForConfirmation({
  rpc,
  subscriptions,
  signature,
  lastValidBlockHeight,
  pollIntervalMs = DEFAULT_BLOCK_HEIGHT_POLL_INTERVAL_MS,
}: ConfirmationParams): Promise<void> {
  const brandedSignature = toSignature(signature);
  const abortController = new AbortController();
  let done = false;

  const expiry = new Promise<"expired">(resolve => {
    void (async () => {
      let blockHeight = await readBlockHeight(rpc);
      if (done) return;
      while (blockHeight <= lastValidBlockHeight) {
        await sleep(pollIntervalMs);
        if (done) return;
        blockHeight = await readBlockHeight(rpc);
        if (done) return;
      }
      resolve("expired");
    })();
  });

  let outcome: Confirmation | "expired";
  try {
    outcome = await Promise.race([
      confirmationFromNetwork({
        rpc,
        subscriptions,
        signature: brandedSignature,
        abortSignal: abortController.signal,
      }),
      expiry,
    ]);
  } finally {
    done = true;
    abortController.abort();
  }

  if (outcome === "expired") {
    if (await hasLandedSuccessfully(rpc, brandedSignature)) return;
    throw new SolanaTxConfirmationTimeout();
  }
  if (outcome.err) throw failure(signature, outcome.err);
}
