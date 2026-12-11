import { firstValueFrom, reduce } from "rxjs";
import type { Account, BridgeCacheSystem } from "@ledgerhq/types-live";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountEntry, AccountUUID } from "@domain/entity-account";
import type {
  AccountSyncContext,
  LegacyAccountsSyncEntry,
} from "@domain/entity-account/cloud-sync";
import { AccountContextSchema } from "@domain/entity-account-context";
import { decodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/accountId";
import { asDerivationMode } from "@ledgerhq/ledger-wallet-framework/derivation";
import { accountContextOf, fromLegacyAccount } from "../account/accountDescriptor";
import { placeholderAccount } from "../account-data/full-sync/placeholderAccount";
import { getAccountBridge } from "../bridge";
import { legacySyncConfig } from "../bridge/syncConfig";

/** The descriptor and context of the account a Ledger Sync v1 entry names: its xpub or address, and Aleo's view key, are fields of its id. */
export function migrateLegacyEntry(entry: LegacyAccountsSyncEntry): {
  descriptor: AccountDescriptor;
  context?: AccountSyncContext;
} {
  const descriptor = fromLegacyAccount({
    id: entry.id,
    currency: { id: entry.currencyId },
    derivationMode: asDerivationMode(entry.derivationMode),
    index: entry.index,
    freshAddress: entry.freshAddress,
    seedIdentifier: entry.seedIdentifier,
    xpub: decodeAccountId(entry.id).xpubOrAddress,
  });
  const context = accountContextOf({ id: entry.id, currency: { id: entry.currencyId } });
  return context ? { descriptor, context } : { descriptor };
}

/** The contexts the legacy accounts keep in their id (Aleo: the view key), by the AccountUUID of their entry. */
export function legacyAccountContexts(
  accounts: readonly { id: string; currency: { id: string } }[],
  entries: readonly AccountEntry[],
): Partial<Record<AccountUUID, AccountSyncContext>> {
  const uuidByLegacyId = new Map<string, AccountUUID>(
    entries.flatMap(entry =>
      entry.legacyId ? [[entry.legacyId, entry.accountUUID] as const] : [],
    ),
  );
  const contexts: Partial<Record<AccountUUID, AccountSyncContext>> = {};
  for (const account of accounts) {
    const accountUUID = uuidByLegacyId.get(account.id);
    const context = accountUUID && accountContextOf(account);
    if (accountUUID && context) contexts[accountUUID] = context;
  }
  return contexts;
}

export type ImportRemoteAccountOptions = {
  bridgeCache: BridgeCacheSystem;
  blacklistedTokenIds: string[];
};

/** The legacy account of a remote-only entry: its FullSync placeholder after a first full sync. */
export async function importRemoteAccount(
  descriptor: AccountDescriptor,
  { bridgeCache, blacklistedTokenIds }: ImportRemoteAccountOptions,
  syncedContext?: AccountSyncContext,
): Promise<Account> {
  const context = AccountContextSchema.safeParse(syncedContext);
  const placeholder = await placeholderAccount(
    descriptor,
    context.success ? context.data : undefined,
  );
  await bridgeCache.prepareCurrency(placeholder.currency);
  const bridge = await getAccountBridge(placeholder);
  return firstValueFrom(
    bridge
      .sync(placeholder, legacySyncConfig(placeholder.currency.id, blacklistedTokenIds))
      .pipe(reduce((account, update: (a: Account) => Account) => update(account), placeholder)),
  );
}
