import { log } from "@ledgerhq/logs";
import { patchOperationWithHash } from "@ledgerhq/ledger-wallet-framework/operation";
import type { Account, Operation, SignedOperation } from "@ledgerhq/types-live";
import type {
  SentTransferOutcome,
  SponsoredCoinApi,
} from "../../../bridge/generic-coin-framework/sponsored";
import {
  getRent,
  setUnresolvedTransfer,
} from "../../../bridge/generic-coin-framework/sponsoredRents";
import {
  SponsoredTransferUnresolvedError,
  admitRentedTransfer,
  withSponsoredBurn,
} from "../../../bridge/generic-coin-framework/sponsoredTransfer";
import { SponsoredTransferFailedError } from "./errors";

export type Broadcast = (signedOperation: SignedOperation) => Promise<Operation>;

/** Broadcasts a rent's transfer and keeps track of it until its outcome is known. Given the same
 * bytes again, it looks them up first: they're sent once more only if they may still be missing. */
export async function sendSponsoredTransfer({
  seam,
  account,
  paymentTxId,
  signedOperation,
  broadcast,
  filePendingOperation,
  releasePendingOperation,
}: Readonly<{
  seam: SponsoredCoinApi;
  account: Account;
  paymentTxId: string;
  signedOperation: SignedOperation;
  broadcast: Broadcast;
  filePendingOperation: (operation: Operation) => void;
  releasePendingOperation: (txId: string) => void;
}>): Promise<Operation> {
  const { txId, rawDataHex, expiresAt } = seam.describeSentTransfer(signedOperation.signature);
  let operation = patchOperationWithHash(signedOperation.operation, txId);

  const readOutcome = (): Promise<SentTransferOutcome> =>
    seam.readSentTransfer(txId).catch(error => {
      log("sponsored-send", "sponsored transfer lookup failed", { error });
      return "unknown";
    });

  const sentBefore = getRent(paymentTxId)?.unresolvedTransfer ?? null;
  if (sentBefore) {
    if (sentBefore.txId !== txId) throw new SponsoredTransferUnresolvedError();
    const outcome = await readOutcome();
    if (outcome === "succeeded") {
      setUnresolvedTransfer(paymentTxId, null);
      return operation;
    }
    if (outcome === "failed" || (outcome === "absent" && sentBefore.refused)) {
      setUnresolvedTransfer(paymentTxId, null);
      releasePendingOperation(txId);
      throw new SponsoredTransferFailedError();
    }
    if (Date.now() >= expiresAt) throw new SponsoredTransferUnresolvedError();
    const burn = await admitRentedTransfer(seam, account, paymentTxId, rawDataHex);
    operation = withSponsoredBurn(operation, burn);
  }

  // Before the broadcast: from here on, another transfer could pay the recipient twice.
  setUnresolvedTransfer(paymentTxId, { txId, signedOperation, refused: false });
  try {
    const sent = await broadcast({ ...signedOperation, operation });
    setUnresolvedTransfer(paymentTxId, null);
    return sent;
  } catch (error) {
    const refused = seam.isTransferRefused(error) && (sentBefore?.refused ?? true);
    const neverAccepted = refused && (await readOutcome()) === "absent";
    if (neverAccepted) {
      setUnresolvedTransfer(paymentTxId, null);
      releasePendingOperation(txId);
    } else {
      setUnresolvedTransfer(paymentTxId, { txId, signedOperation, refused });
      filePendingOperation(operation);
    }
    throw error;
  }
}
