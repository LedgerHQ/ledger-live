import { mergeOpsKeepingOlder } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import type { Operation } from "@ledgerhq/types-live";

export function mergeRefetchedOperations<T extends Operation>(
  existing: T[],
  fetched: T[],
  refetchedHashes: Iterable<string>,
): T[] {
  const hashes = new Set(refetchedHashes);
  const fetchedIds = new Set(fetched.map(({ id }) => id));
  const stillValid = existing.filter(({ id, hash }) => fetchedIds.has(id) || !hashes.has(hash));
  return mergeOpsKeepingOlder(stillValid, fetched) as T[];
}
