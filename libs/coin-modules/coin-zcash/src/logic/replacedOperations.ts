import { removeReplaced } from "@ledgerhq/wallet-btc/operations";
import type { ReplaceableOperation } from "@ledgerhq/wallet-btc/operations";

/**
 * The operations without the transparent transactions a confirmed one replaced and the unconfirmed
 * ones that expired, as a sync leaves them. It lets code that merges operations outside a sync
 * apply the same filtering.
 */
export const withoutReplacedOperations = <T extends ReplaceableOperation>(
  operations: T[],
  now = Date.now(),
): T[] => removeReplaced(operations, now);
