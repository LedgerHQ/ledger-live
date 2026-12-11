import {
  parseAccountDescriptor,
  serializeAccountDescriptor,
  type AccountDescriptor,
} from "@domain/entity-account-descriptor";
import { computeAccountUUID } from "../descriptor/computeAccountUUID";
import type { AccountUUID } from "../accountUUID";
import {
  AccountsSyncStateSchema,
  LegacyAccountsSyncEntrySchema,
  type AccountSyncContext,
  type AccountsSyncContext,
  type LegacyAccountsSyncEntry,
} from "./schema";

export type SyncedDescriptor = {
  accountUUID: AccountUUID;
  descriptor: AccountDescriptor;
  serialized: string;
  /** The v1 id it was migrated from. */
  legacyId?: string;
};

export type UnmigratedEntry = { legacyId: string; raw: unknown };

export type ReadAccountsSyncState = {
  descriptors: SyncedDescriptor[];
  unmigrated: UnmigratedEntry[];
  /** By AccountUUID: the v2 `contexts`, and those of the migrated v1 entries. */
  contexts: Record<string, AccountSyncContext>;
  isLegacy: boolean;
  /** Kept verbatim: entries a newer version wrote, and fields of the object this version does not know. */
  foreignDescriptors: unknown[];
  foreignUnmigrated: unknown[];
  rest: Record<string, unknown>;
};

const MAX_CACHED = 5000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads either wire format into descriptors; parsed strings are cached since the loop rereads them every tick. */
export function createDistantStateReader({ migrateLegacyEntry }: AccountsSyncContext) {
  const cache = new Map<string, SyncedDescriptor | null>();

  const fromString = (raw: string): SyncedDescriptor | null => {
    const cached = cache.get(raw);
    if (cached !== undefined) return cached;
    let result: SyncedDescriptor | null = null;
    try {
      const descriptor = parseAccountDescriptor(raw);
      result = { accountUUID: computeAccountUUID(descriptor), descriptor, serialized: raw };
    } catch {
      result = null;
    }
    if (cache.size >= MAX_CACHED) cache.clear();
    cache.set(raw, result);
    return result;
  };

  return (raw: unknown): ReadAccountsSyncState => {
    const state: ReadAccountsSyncState = {
      descriptors: [],
      unmigrated: [],
      contexts: {},
      isLegacy: false,
      foreignDescriptors: [],
      foreignUnmigrated: [],
      rest: {},
    };

    const readLegacy = (entry: LegacyAccountsSyncEntry, raw: unknown) => {
      try {
        const { descriptor, context } = migrateLegacyEntry(entry);
        const accountUUID = computeAccountUUID(descriptor);
        const serialized = serializeAccountDescriptor(descriptor);
        state.descriptors.push({ accountUUID, descriptor, serialized, legacyId: entry.id });
        if (context) state.contexts[accountUUID] = context;
      } catch {
        state.unmigrated.push({ legacyId: entry.id, raw });
      }
    };

    const pushLegacy = (item: unknown, foreign: unknown[]) => {
      const entry = LegacyAccountsSyncEntrySchema.safeParse(item);
      if (entry.success) readLegacy(entry.data, item);
      else foreign.push(item);
    };

    if (Array.isArray(raw)) {
      state.isLegacy = true;
      for (const item of raw) pushLegacy(item, []);
      return state;
    }
    const parsed = AccountsSyncStateSchema.safeParse(raw);
    if (!parsed.success || !isRecord(raw)) return state;
    const {
      descriptors: _descriptors,
      unmigrated: _unmigrated,
      contexts: _contexts,
      ...rest
    } = raw;
    state.rest = rest;
    for (const [uuid, context] of Object.entries(parsed.data.contexts ?? {})) {
      if (isRecord(context)) state.contexts[uuid] = context;
    }
    for (const item of parsed.data.descriptors) {
      const read = typeof item === "string" ? fromString(item) : null;
      if (read) state.descriptors.push(read);
      else state.foreignDescriptors.push(item);
    }
    for (const item of parsed.data.unmigrated ?? []) pushLegacy(item, state.foreignUnmigrated);
    return state;
  };
}
