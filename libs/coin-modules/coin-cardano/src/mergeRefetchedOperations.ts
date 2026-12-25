import { mergeOpsKeepingOlder, sameOp } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import type { Operation } from "@ledgerhq/types-live";
import isEqual from "lodash/isEqual";
import type { CardanoOperationExtra } from "./types";

const voteTargetOf = ({ extra }: Operation) =>
  (extra as CardanoOperationExtra | undefined)?.voteTarget;

export function mergeRefetchedOperations<T extends Operation>(
  existing: T[],
  fetched: T[],
  refetchedHashes: Iterable<string>,
): T[] {
  const hashes = new Set(refetchedHashes);
  const fetchedById = new Map(fetched.map(operation => [operation.id, operation]));
  const stillValid = existing.filter(operation => {
    if (!hashes.has(operation.hash)) return true;
    const refetched = fetchedById.get(operation.id);
    return (
      refetched !== undefined &&
      sameOp(operation, refetched) &&
      isEqual(voteTargetOf(operation), voteTargetOf(refetched)) &&
      isEqual(operation.subOperations, refetched.subOperations)
    );
  });
  return mergeOpsKeepingOlder(stillValid, fetched) as T[];
}
