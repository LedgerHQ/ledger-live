import { useCallback, useState } from "react";
import type { SignedOperation } from "@ledgerhq/types-live";
import type { RentedTransferSignature } from "../hooks/useSendFlowSignatureCore";
import type { Broadcast } from "./sendSponsoredTransfer";
import { SPONSORED_PHASE, type SponsoredState } from "./types";
import type { SponsoredSendActions } from "./useSponsoredSendOrchestration";

/** The rent's transfer a signature step signs and broadcasts; `rentedTransfer` is null for any other
 * send, whose broadcast is left as is. Read once at mount: an outcome reported after a re-craft is
 * dropped as stale. */
export function useSponsoredTransfer(
  broadcast: Broadcast,
  state: Pick<SponsoredState, "phase" | "paymentTxId" | "unresolvedTransfer">,
  { sendTransfer }: Pick<SponsoredSendActions, "sendTransfer">,
): Readonly<{ rentedTransfer: RentedTransferSignature | null; broadcast: Broadcast }> {
  const [rentedTransfer] = useState<RentedTransferSignature | null>(() =>
    state.phase === SPONSORED_PHASE.TRANSFER
      ? {
          paymentTxId: state.paymentTxId,
          sentOperation: state.unresolvedTransfer?.signedOperation ?? null,
        }
      : null,
  );
  const broadcastTransfer = useCallback(
    (signedOperation: SignedOperation) =>
      rentedTransfer
        ? sendTransfer(signedOperation, rentedTransfer.paymentTxId, broadcast)
        : broadcast(signedOperation),
    [broadcast, rentedTransfer, sendTransfer],
  );
  return { rentedTransfer, broadcast: broadcastTransfer };
}
