import type { Account, TransactionCommon } from "@ledgerhq/types-live";
import type { CloudSyncDataManager, DistantDiff, UpdateDiff } from "@shared/cloud-sync-module";
import {
  accountDescriptorKey,
  serializeAccountDescriptor,
  type AccountDescriptor,
} from "@domain/entity-account-descriptor";
import { firstValueFrom, reduce, type Observable } from "rxjs";
import { promiseAllBatched } from "@ledgerhq/live-promise";
import {
  shouldRetryImportAccount,
  type CloudSyncDataManagerResolutionContext,
} from "./cloudSyncModule";
import { descriptorToAccount } from "./descriptorToAccount";
import {
  accountsDistantStateSchema,
  legacyKey,
  readAccountsState,
  type AccountDescriptorsState,
  type AccountsDistantState,
  type SyncedAccount,
  type ToDescriptor,
} from "./distantState";
import type { NonImportedAccountInfo } from "./schema";

export type AccountsSyncContext = CloudSyncDataManagerResolutionContext & {
  /** live-common `fromLegacyAccount` */
  toDescriptor: ToDescriptor;
  /** live-common FullSync `placeholderAccount`: the account the first sync fills */
  toPlaceholderAccount: (descriptor: AccountDescriptor) => Promise<Account>;
};

type LocalData = {
  list: Account[];
  nonImportedAccountInfos: NonImportedAccountInfo[];
};

type ManagerUpdate = {
  removed: string[];
  added: Account[];
  nonImportedAccountInfos: NonImportedAccountInfo[];
};

/** Every key an account is known by on the wire: its descriptor key, and its legacy id for a v1 entry. */
type LocalAccountKeys = { account: Account; keys: string[]; descriptor?: AccountDescriptor };

function keysOf(entry: SyncedAccount): string[] {
  return entry.legacyId !== undefined && entry.key !== legacyKey(entry.legacyId)
    ? [entry.key, legacyKey(entry.legacyId)]
    : [entry.key];
}

function createLocalIndex(toDescriptor: ToDescriptor) {
  const cache = new WeakMap<Account, LocalAccountKeys>();
  return (account: Account): LocalAccountKeys => {
    const cached = cache.get(account);
    if (cached) return cached;
    let descriptor: AccountDescriptor | undefined;
    try {
      descriptor = toDescriptor(account);
    } catch {
      descriptor = undefined;
    }
    const keys = [legacyKey(account.id)];
    if (descriptor) keys.unshift(accountDescriptorKey(descriptor));
    const entry = { account, keys, descriptor };
    cache.set(account, entry);
    return entry;
  };
}

const hasAny = (set: Set<string>, keys: string[]) => keys.some(k => set.has(k));

/** A legacy nonImportedAccountInfo id is a raw account id: it names the v1 entry of that id. */
const nonImportedKeys = (infos: NonImportedAccountInfo[]) =>
  new Set(infos.flatMap(({ id }) => [id, legacyKey(id)]));

function serializeState(
  base: ReturnType<typeof readAccountsState>,
  kept: SyncedAccount[],
  added: string[],
): AccountDescriptorsState {
  const descriptors: unknown[] = [];
  const unmigrated: unknown[] = [];
  for (const entry of kept) {
    if ("descriptor" in entry) descriptors.push(entry.serialized);
    else unmigrated.push(entry.raw);
  }
  descriptors.push(...base.foreignDescriptors, ...added);
  unmigrated.push(...base.foreignUnmigrated);
  return {
    ...base.rest,
    descriptors,
    ...(unmigrated.length > 0 && { unmigrated }),
  };
}

function indexByKeys(entries: SyncedAccount[]): Map<string, SyncedAccount> {
  const byKey = new Map<string, SyncedAccount>();
  for (const entry of entries) {
    for (const key of keysOf(entry)) if (!byKey.has(key)) byKey.set(key, entry);
  }
  return byKey;
}

/** legacy:<id> to descriptor key, for the v1 entries latest held: an incoming v2 document has lost them. */
function legacyAliases(entries: SyncedAccount[]): Map<string, string> {
  const aliases = new Map<string, string>();
  for (const entry of entries) {
    if (entry.legacyId !== undefined) aliases.set(legacyKey(entry.legacyId), entry.key);
  }
  return aliases;
}

/** The incoming entry a nonImportedAccountInfo names, by descriptor key, legacy id or a legacy id latest knew. */
function findPending(
  id: string,
  incomingByKey: Map<string, SyncedAccount>,
  aliases: Map<string, string>,
): SyncedAccount | undefined {
  for (const key of [id, legacyKey(id)]) {
    const alias = aliases.get(key);
    const entry =
      incomingByKey.get(key) ?? (alias === undefined ? undefined : incomingByKey.get(alias));
    if (entry) return entry;
  }
  return undefined;
}

async function integrateAccount<T extends TransactionCommon>(
  placeholder: Account,
  { getAccountBridge, bridgeCache, blacklistedTokenIds }: AccountsSyncContext,
): Promise<Account> {
  const bridge = await getAccountBridge<T>(placeholder);
  await bridgeCache.prepareCurrency(placeholder.currency);
  const synced: Observable<Account> = bridge
    .sync(placeholder, { paginationConfig: {}, blacklistedTokenIds })
    .pipe(reduce((a, f: (_: Account) => Account) => f(a), placeholder));
  return firstValueFrom(synced);
}

/** An added account of an id held locally replaces it in place: it carries the key the local one lacked. */
function applyUpdate(localData: LocalData, update: ManagerUpdate): LocalData {
  const removed = new Set(update.removed);
  const addedById = new Map(update.added.map(a => [a.id, a]));
  const list = localData.list.flatMap(account => {
    const replacement = addedById.get(account.id);
    if (!replacement) return removed.has(account.id) ? [] : [account];
    addedById.delete(account.id);
    return [replacement];
  });
  return {
    list: [...list, ...addedById.values()],
    nonImportedAccountInfos: update.nonImportedAccountInfos,
  };
}

export function bindDescriptorsCtx(
  ctx: AccountsSyncContext,
): CloudSyncDataManager<
  LocalData,
  ManagerUpdate,
  typeof accountsDistantStateSchema,
  AccountsDistantState
> {
  const localKeysOf = createLocalIndex(ctx.toDescriptor);

  function diffLocalToDistant(
    localData: LocalData,
    latestState: AccountsDistantState | null,
  ): DistantDiff<AccountsDistantState> {
    const distant = readAccountsState(ctx.toDescriptor, latestState);
    const distantKeys = new Set(distant.accounts.flatMap(entry => keysOf(entry)));

    const localKeys = new Set<string>();
    const descriptorKeyById = new Map<string, string>();
    const added: string[] = [];
    const addedKeys = new Set<string>();
    for (const account of localData.list) {
      const { keys, descriptor } = localKeysOf(account);
      keys.forEach(k => localKeys.add(k));
      if (!descriptor) continue;
      const [key] = keys;
      descriptorKeyById.set(legacyKey(account.id), key);
      if (distantKeys.has(key) || addedKeys.has(key)) continue;
      addedKeys.add(key);
      added.push(serializeAccountDescriptor(descriptor));
    }

    const pending = nonImportedKeys(localData.nonImportedAccountInfos);
    let dropped = 0;
    const kept = distant.accounts.filter(entry => {
      const keys = keysOf(entry);
      const localKey = entry.legacyId && descriptorKeyById.get(legacyKey(entry.legacyId));
      const replacedByLocal = localKey !== undefined && localKey !== entry.key;
      const keep = !replacedByLocal && (hasAny(localKeys, keys) || hasAny(pending, keys));
      if (!keep) dropped++;
      return keep;
    });

    const migrating = distant.isLegacy && Array.isArray(latestState) && latestState.length > 0;
    const hasChanges = added.length > 0 || dropped > 0 || migrating;
    if (!hasChanges) return { hasChanges: false, nextState: latestState ?? { descriptors: [] } };
    return { hasChanges: true, nextState: serializeState(distant, kept, added) };
  }

  async function resolveIncrementalUpdate(
    localData: LocalData,
    latestState: AccountsDistantState | null,
    incomingState: AccountsDistantState | null,
  ): Promise<UpdateDiff<ManagerUpdate>> {
    if (!incomingState) return { hasChanges: false };
    const latest = readAccountsState(ctx.toDescriptor, latestState);
    const incoming = readAccountsState(ctx.toDescriptor, incomingState);
    const latestKeys = new Set(latest.accounts.flatMap(entry => keysOf(entry)));
    const incomingKeys = new Set(incoming.accounts.flatMap(entry => keysOf(entry)));
    const incomingByKey = indexByKeys(incoming.accounts);
    const aliases = legacyAliases(latest.accounts);

    const local = localData.list.map(account => localKeysOf(account));
    const localKeys = new Set(local.flatMap(l => l.keys));
    const existingIds = new Set(localData.list.map(a => a.id));

    const removedIds = local
      .filter(({ keys }) => hasAny(latestKeys, keys) && !hasAny(incomingKeys, keys))
      .map(({ account }) => account.id);

    const toImport = new Map<string, SyncedAccount>();
    for (const entry of incoming.accounts) {
      const keys = keysOf(entry);
      if (!hasAny(latestKeys, keys) && !hasAny(localKeys, keys)) toImport.set(entry.key, entry);
    }

    let hasChanges = false;
    const nextNonImported = new Map<string, NonImportedAccountInfo>();
    const previousAttempts = new Map<string, NonImportedAccountInfo>();
    for (const info of localData.nonImportedAccountInfos) {
      const entry = findPending(info.id, incomingByKey, aliases);
      const resolved = entry !== undefined && !hasAny(localKeys, keysOf(entry));
      if (!resolved || entry.key !== info.id) hasChanges = true;
      if (!resolved) continue;
      previousAttempts.set(entry.key, info);
      if (shouldRetryImportAccount(Date.now() - info.attemptsLastTimestamp, info.attempts)) {
        toImport.set(entry.key, entry);
      } else {
        nextNonImported.set(entry.key, { ...info, id: entry.key });
      }
    }

    const importEntry = async (entry: SyncedAccount): Promise<Account | undefined> => {
      try {
        const placeholder =
          "descriptor" in entry
            ? await ctx.toPlaceholderAccount(entry.descriptor)
            : descriptorToAccount(entry.legacy);
        return await integrateAccount(placeholder, ctx);
      } catch (error) {
        const previous = previousAttempts.get(entry.key);
        const { name, message } = error instanceof Error ? error : new Error(String(error));
        hasChanges = true;
        nextNonImported.set(entry.key, {
          id: entry.key,
          attempts: (previous?.attempts ?? 0) + 1,
          attemptsLastTimestamp: Date.now(),
          error: { name, message },
        });
        return undefined;
      }
    };
    const imported = await promiseAllBatched(3, [...toImport.values()], importEntry);

    const added = imported.filter((a): a is Account => a !== undefined);
    const addedIds = new Set(added.map(a => a.id));
    const removed = removedIds.filter(id => !addedIds.has(id));
    const withoutDescriptor = new Set(local.filter(l => !l.descriptor).map(l => l.account.id));
    const newAccounts = added.filter(
      a =>
        !existingIds.has(a.id) ||
        (withoutDescriptor.has(a.id) && localKeysOf(a).descriptor !== undefined),
    );

    if (!hasChanges && newAccounts.length === 0 && removed.length === 0) {
      return { hasChanges: false };
    }
    return {
      hasChanges: true,
      update: {
        removed,
        added: newAccounts,
        nonImportedAccountInfos: [...nextNonImported.values()],
      },
    };
  }

  return {
    schema: accountsDistantStateSchema,
    diffLocalToDistant,
    resolveIncrementalUpdate,
    applyUpdate,
  };
}
