import type { Account, AccountLike, AccountId } from "@ledgerhq/types-live";

/**
 * Main (chain) accounts indexed by id. Used to resolve the parent of a
 * `TokenAccount` exposed by `buildAssetDistribution` so the consumer can render
 * the parent's fresh address, name, etc.
 */
export function buildMainAccountByIdMap(accounts: readonly AccountLike[]): Map<AccountId, Account> {
  const map = new Map<AccountId, Account>();
  for (const a of accounts) {
    if (a.type === "Account") {
      map.set(a.id, a);
    }
  }
  return map;
}

export function lookupParentAccountFromMap(
  mainAccountById: ReadonlyMap<AccountId, Account>,
  id: string,
): Account | null {
  return mainAccountById.get(id) ?? null;
}
