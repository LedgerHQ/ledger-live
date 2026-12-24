import type { AccountUUID } from "@domain/entity-account";
import {
  createMemoryHistoryStore,
  createMemoryStateStore,
  type HistoryStore,
  type StateStore,
} from "@ledgerhq/account-module-framework";

export type AccountStores = {
  readonly state: StateStore;
  readonly history: HistoryStore;
};

export type AccountStoresOf = (accountUUID: AccountUUID) => AccountStores;

export function createMemoryAccountStores(): AccountStoresOf {
  const storesByAccount = new Map<AccountUUID, AccountStores>();
  return accountUUID => {
    const existing = storesByAccount.get(accountUUID);
    if (existing) return existing;
    const created = { state: createMemoryStateStore(), history: createMemoryHistoryStore() };
    storesByAccount.set(accountUUID, created);
    return created;
  };
}
