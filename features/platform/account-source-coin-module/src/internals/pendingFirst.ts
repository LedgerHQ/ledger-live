import type { AccountOperation } from "@ledgerhq/account-module-framework";
import type { Page } from "@ledgerhq/coin-module-framework/api/types";

/** The first page with the pending operations it does not hold yet, the pending ones first; a transaction the page holds confirmed is no longer pending. */
export function withPendingOperations(
  page: Page<AccountOperation>,
  pending: readonly AccountOperation[],
): Page<AccountOperation> {
  const ids = new Set(page.items.map(op => op.id));
  const confirmedHashes = new Set(
    page.items.filter(op => op.block !== null && op.hash).map(op => op.hash),
  );
  const missing = pending.filter(
    op => !ids.has(op.id) && !(op.hash && confirmedHashes.has(op.hash)),
  );
  return { ...page, items: [...missing, ...page.items] };
}

/** A later page without the pending operations the first page already listed. */
export const withoutPendingOperations = (page: Page<AccountOperation>): Page<AccountOperation> => ({
  ...page,
  items: page.items.filter(op => op.block !== null),
});
