import { useCallback } from "react";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import type { GenericTransactionRaw } from "../../../bridge/generic-coin-framework/types";
import { SPONSORED_PHASE, type SponsoredState } from "./types";

type Broadcast = (signedOperation: SignedOperation) => Promise<Operation>;

function withSponsoredBurn(operation: Operation, burn: bigint): Operation {
  if (!operation.transactionRaw) return operation;
  const transactionRaw: GenericTransactionRaw = {
    ...(operation.transactionRaw as GenericTransactionRaw),
    sponsoredBurn: burn.toString(),
  };
  return { ...operation, transactionRaw };
}

/** Records on TX-C's optimistic operation the native amount it burns, so a send made before the sync
 * sees it as spent. Every other broadcast is left as is. */
export function useSponsoredTransferBroadcast(
  broadcast: Broadcast,
  { phase, boundOffer }: Pick<SponsoredState, "phase" | "boundOffer">,
): Broadcast {
  const burn = phase === SPONSORED_PHASE.TRANSFER ? boundOffer?.networkFees.transfer : undefined;
  return useCallback(
    async signedOperation => {
      const operation = await broadcast(signedOperation);
      return burn === undefined ? operation : withSponsoredBurn(operation, burn);
    },
    [broadcast, burn],
  );
}
