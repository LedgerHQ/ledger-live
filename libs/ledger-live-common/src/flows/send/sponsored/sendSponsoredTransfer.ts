import { log } from "@ledgerhq/logs";
import { patchOperationWithHash } from "@ledgerhq/ledger-wallet-framework/operation";
import type { Account, Operation, SignedOperation } from "@ledgerhq/types-live";
import type {
  SentTransfer,
  SentTransferOutcome,
  SponsoredCoinApi,
} from "../../../bridge/generic-coin-framework/sponsored";
import {
  getRent,
  setSignedTransfer,
  type SignedTransfer,
} from "../../../bridge/generic-coin-framework/sponsoredRents";
import {
  SponsoredTransferUnresolvedError,
  admitRentedTransfer,
  withSponsoredBurn,
} from "../../../bridge/generic-coin-framework/sponsoredTransfer";
import {
  SponsoredSendClosedError,
  SponsoredTransferExpiredError,
  SponsoredTransferFailedError,
} from "./errors";

export type Broadcast = (signedOperation: SignedOperation) => Promise<Operation>;

type TransferToSend = Readonly<{
  seam: SponsoredCoinApi;
  account: Account;
  paymentTxId: string;
  signedOperation: SignedOperation;
  broadcast: Broadcast;
  filePendingOperation: (operation: Operation) => void;
  releasePendingOperation: (txId: string) => void;
  /** Whether the flow that signed the transfer was closed or reset. */
  isStale: () => boolean;
}>;

const sendsInProgress = new Map<string, Promise<Operation>>();

/** Broadcasts a rent's transfer and keeps track of it until its outcome is known. Given the same
 * bytes again, it looks them up first: they're sent once more only if they may still be missing. */
export async function sendSponsoredTransfer(transfer: TransferToSend): Promise<Operation> {
  const sentTransfer = transfer.seam.describeSentTransfer(transfer.signedOperation.signature);
  const { txId } = sentTransfer;
  const inProgress = sendsInProgress.get(txId);
  if (inProgress) return inProgress;

  // No await since the lookup: the same bytes can't be sent twice at once.
  const sending = send(transfer, sentTransfer).finally(() => sendsInProgress.delete(txId));
  sendsInProgress.set(txId, sending);
  return sending;
}

async function send(transfer: TransferToSend, sentTransfer: SentTransfer): Promise<Operation> {
  const { seam, account, paymentTxId, signedOperation, broadcast, filePendingOperation } = transfer;
  const { txId, rawDataHex } = sentTransfer;
  const earlier = getRent(paymentTxId)?.signedTransfer ?? null;
  if (earlier && earlier.txId !== txId) throw new SponsoredTransferUnresolvedError();
  if (earlier?.sent) return earlier.sent;

  if (earlier) {
    const settled = await settleEarlierSend(transfer, earlier);
    if (settled) return settled;
  } else {
    // Before any await: from here on, another transfer could pay the recipient twice.
    setSignedTransfer(paymentTxId, { txId, signedOperation, sent: null });
  }

  let attempt: SignedTransfer;
  try {
    assertCanGoOut(transfer, sentTransfer);
    // Signing can outlast the rental.
    const burn = await admitRentedTransfer(seam, account, paymentTxId, rawDataHex);
    const signed = patchOperationWithHash(signedOperation.operation, txId);
    const operation = withSponsoredBurn(signed, burn);
    attempt = { txId, signedOperation: { ...signedOperation, operation }, sent: null };
    setSignedTransfer(paymentTxId, attempt);
    // After that write, whose subscribers can close the flow, and with no await to the broadcast.
    assertCanGoOut(transfer, sentTransfer);
  } catch (error) {
    setSignedTransfer(paymentTxId, earlier);
    throw error;
  }

  try {
    const sent = await broadcast(attempt.signedOperation);
    setSignedTransfer(paymentTxId, { ...attempt, sent });
    return sent;
  } catch (error) {
    filePendingOperation(attempt.signedOperation.operation);
    throw error;
  }
}

function assertCanGoOut({ isStale }: TransferToSend, { expiresAt }: SentTransfer): void {
  if (isStale()) throw new SponsoredSendClosedError();
  if (Date.now() >= expiresAt) throw new SponsoredTransferExpiredError();
}

/** The operation of a transfer the chain already has; null while its outcome is unknown. */
async function settleEarlierSend(
  { seam, paymentTxId, releasePendingOperation }: TransferToSend,
  earlier: SignedTransfer,
): Promise<Operation | null> {
  const { txId, signedOperation } = earlier;
  const outcome = await seam.readSentTransfer(txId).catch((error): SentTransferOutcome => {
    log("sponsored-send", "sponsored transfer lookup failed", { error });
    return "unknown";
  });
  switch (outcome) {
    case "succeeded": {
      const sent = patchOperationWithHash(signedOperation.operation, txId);
      setSignedTransfer(paymentTxId, { ...earlier, sent });
      return sent;
    }
    case "failed":
      setSignedTransfer(paymentTxId, null);
      releasePendingOperation(txId);
      throw new SponsoredTransferFailedError();
    default:
      return null;
  }
}
