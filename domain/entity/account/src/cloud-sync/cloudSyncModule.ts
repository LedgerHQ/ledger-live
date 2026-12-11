import { serializeAccountDescriptor } from "@domain/entity-account-descriptor";
import type { CloudSyncDataManager, DistantDiff, UpdateDiff } from "@shared/cloud-sync-module";
import type { AccountEntry } from "../schema";
import type { AccountUUID } from "../accountUUID";
import { createDistantStateReader, type ReadAccountsSyncState } from "./distantState";
import {
  accountsSyncSchema,
  type AccountSyncContext,
  type AccountsSyncContext,
  type AccountsSyncDistantState,
  type AccountsSyncLocalState,
  type AccountsSyncState,
  type AccountsSyncUpdate,
} from "./schema";

/** A generated account (`mock` purpose) never leaves the instance. */
const syncedEntries = (entries: AccountEntry[]) =>
  entries.filter(entry => entry.descriptor.purpose === "account");

/** Where a distant document holds an account: its AccountUUID, or the v1 id it still goes by. */
type Holdings = { uuids: Set<AccountUUID>; legacyIds: Map<string, AccountUUID | null> };

function holdingsOf(state: ReadAccountsSyncState): Holdings {
  const legacyIds = new Map<string, AccountUUID | null>();
  for (const d of state.descriptors) if (d.legacyId) legacyIds.set(d.legacyId, d.accountUUID);
  for (const u of state.unmigrated) legacyIds.set(u.legacyId, null);
  return { uuids: new Set(state.descriptors.map(d => d.accountUUID)), legacyIds };
}

/** Whether `state` holds the entry: by AccountUUID, by its legacy id, or through the AccountUUID `aliases` gave that id. */
function holds(state: Holdings, entry: AccountEntry, aliases?: Holdings): boolean {
  if (state.uuids.has(entry.accountUUID)) return true;
  if (!entry.legacyId) return false;
  if (state.legacyIds.has(entry.legacyId)) return true;
  const alias = aliases?.legacyIds.get(entry.legacyId);
  return alias != null && state.uuids.has(alias);
}

function serialize(
  base: ReadAccountsSyncState,
  descriptors: string[],
  unmigrated: unknown[],
  contexts: Record<string, AccountSyncContext>,
): AccountsSyncState {
  const all = [...descriptors, ...base.foreignDescriptors];
  const carried = [...unmigrated, ...base.foreignUnmigrated];
  return {
    ...base.rest,
    descriptors: all,
    ...(carried.length > 0 && { unmigrated: carried }),
    ...(Object.keys(contexts).length > 0 && { contexts }),
  };
}

const sameContext = (a?: AccountSyncContext, b?: AccountSyncContext) =>
  JSON.stringify(a) === JSON.stringify(b);

/** Syncs the account list as `AccountDescriptor` strings; reads the v1 entries of older versions and rewrites them on the next push. */
export function createAccountsSyncModule(
  ctx: AccountsSyncContext,
): CloudSyncDataManager<
  AccountsSyncLocalState,
  AccountsSyncUpdate,
  typeof accountsSyncSchema,
  AccountsSyncDistantState
> {
  const read = createDistantStateReader(ctx);

  function diffLocalToDistant(
    local: AccountsSyncLocalState,
    latestState: AccountsSyncDistantState | null,
  ): DistantDiff<AccountsSyncDistantState> {
    const distant = read(latestState);
    const entries = syncedEntries(local.entries);
    const localUUIDs = new Set(entries.map(e => e.accountUUID));
    const localUUIDByLegacyId = new Map<string, AccountUUID>(
      entries.flatMap(e => (e.legacyId ? [[e.legacyId, e.accountUUID] as const] : [])),
    );

    const distantUUIDs = new Set(distant.descriptors.map(d => d.accountUUID));
    const added = entries
      .filter(e => !distantUUIDs.has(e.accountUUID))
      .map(e => serializeAccountDescriptor(e.descriptor));

    const replacedByLocal = (legacyId?: string) =>
      legacyId !== undefined && localUUIDByLegacyId.has(legacyId);
    const kept = distant.descriptors.filter(d => {
      if (localUUIDs.has(d.accountUUID)) return true;
      return !local.complete && !replacedByLocal(d.legacyId);
    });
    const carried = distant.unmigrated.filter(u => !replacedByLocal(u.legacyId));

    const keptUUIDs = new Set<string>(kept.map(d => d.accountUUID));
    const droppedUUIDs = new Set<string>(
      distant.descriptors.filter(d => !keptUUIDs.has(d.accountUUID)).map(d => d.accountUUID),
    );
    const contexts: Record<string, AccountSyncContext> = {};
    for (const [uuid, context] of Object.entries(distant.contexts)) {
      if (!droppedUUIDs.has(uuid)) contexts[uuid] = context;
    }
    let contextsChanged = false;
    for (const { accountUUID } of entries) {
      const localContext = local.contexts[accountUUID];
      if (!localContext) continue;
      const merged = { ...distant.contexts[accountUUID], ...localContext };
      if (sameContext(merged, distant.contexts[accountUUID])) continue;
      contexts[accountUUID] = merged;
      contextsChanged = true;
    }

    const dropped =
      distant.descriptors.length - kept.length + distant.unmigrated.length - carried.length;
    const migrating = distant.isLegacy && Array.isArray(latestState) && latestState.length > 0;
    if (added.length === 0 && dropped === 0 && !migrating && !contextsChanged) {
      return { hasChanges: false, nextState: latestState ?? { descriptors: [] } };
    }
    return {
      hasChanges: true,
      nextState: serialize(
        distant,
        [...kept.map(d => d.serialized), ...added],
        carried.map(u => u.raw),
        contexts,
      ),
    };
  }

  function resolve(
    local: AccountsSyncLocalState,
    latestState: AccountsSyncDistantState | null,
    incomingState: AccountsSyncDistantState | null,
  ): UpdateDiff<AccountsSyncUpdate> {
    if (!incomingState) return { hasChanges: false };
    const latest = holdingsOf(read(latestState));
    const incomingDocument = read(incomingState);
    const incoming = holdingsOf(incomingDocument);
    const entries = syncedEntries(local.entries);
    const localUUIDs = new Set(entries.map(e => e.accountUUID));
    const localLegacyIds = new Set<string>(entries.flatMap(e => (e.legacyId ? [e.legacyId] : [])));
    const localAliases = new Set(
      [...localLegacyIds].flatMap(id => {
        const uuid = latest.legacyIds.get(id);
        return uuid ? [uuid] : [];
      }),
    );

    const removed = entries
      .filter(e => holds(latest, e) && !holds(incoming, e, latest))
      .map(e => e.accountUUID);

    const added = incomingDocument.descriptors
      .filter(d => d.descriptor.purpose === "account")
      .filter(d => !latest.uuids.has(d.accountUUID))
      .filter(d => !localUUIDs.has(d.accountUUID) && !localAliases.has(d.accountUUID))
      .filter(d => !(d.legacyId && localLegacyIds.has(d.legacyId)))
      .map(({ accountUUID, descriptor }) => ({ accountUUID, descriptor }));

    if (added.length === 0 && removed.length === 0) return { hasChanges: false };
    return { hasChanges: true, update: { added, removed } };
  }

  function applyUpdate(
    local: AccountsSyncLocalState,
    { added, removed }: AccountsSyncUpdate,
  ): AccountsSyncLocalState {
    const removedSet = new Set(removed);
    const kept = local.entries.filter(e => !removedSet.has(e.accountUUID));
    const keptUUIDs = new Set(kept.map(e => e.accountUUID));
    return {
      ...local,
      entries: [...kept, ...added.filter(e => !keptUUIDs.has(e.accountUUID))],
    };
  }

  return {
    schema: accountsSyncSchema,
    diffLocalToDistant,
    resolveIncrementalUpdate: (local, latest, incoming) =>
      Promise.resolve(resolve(local, latest, incoming)),
    applyUpdate,
  };
}
