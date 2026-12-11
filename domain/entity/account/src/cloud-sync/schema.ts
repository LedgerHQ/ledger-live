import { z } from "zod";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountEntry, RemoteAccountEntry } from "../schema";
import type { AccountUUID } from "../accountUUID";

/** Wire format v1, read only: what older app versions wrote, migrated on the next push. */
export const LegacyAccountsSyncEntrySchema = z.object({
  id: z.string(),
  currencyId: z.string(),
  freshAddress: z.string(),
  seedIdentifier: z.string(),
  derivationMode: z.string(),
  index: z.number(),
});

export type LegacyAccountsSyncEntry = z.infer<typeof LegacyAccountsSyncEntrySchema>;

/** Wire format v2: serialized `AccountDescriptor` strings. Entries are checked by the hooks, so one bad entry never quarantines the slice. */
export const AccountsSyncStateSchema = z.object({
  descriptors: z.array(z.unknown()),
  /** v1 entries no descriptor can express yet, carried verbatim until an instance holding the account replaces them. */
  unmigrated: z.array(z.unknown()).optional(),
  /** What an account needs beside its descriptor (Aleo: its view key), by AccountUUID; the document is end-to-end encrypted. */
  contexts: z.record(z.string(), z.unknown()).optional(),
});

export type AccountsSyncState = z.infer<typeof AccountsSyncStateSchema>;

export const accountsSyncSchema = z.union([
  z.array(LegacyAccountsSyncEntrySchema),
  AccountsSyncStateSchema,
]);

export type AccountsSyncDistantState = LegacyAccountsSyncEntry[] | AccountsSyncState;

/** An `AccountContext` of `@domain/entity-account-context`, opaque here. */
export type AccountSyncContext = Readonly<Record<string, unknown>>;

export type AccountsSyncLocalState = {
  /** The `accounts` slice entries: the legacy accounts' and the remote-only ones. */
  entries: AccountEntry[];
  /** False while a legacy account has no entry: no distant account is removed until it has one. */
  complete: boolean;
  /** The contexts of the legacy accounts that have one, by AccountUUID. */
  contexts: Readonly<Partial<Record<AccountUUID, AccountSyncContext>>>;
};

export type AccountsSyncUpdate = {
  added: RemoteAccountEntry[];
  removed: AccountUUID[];
};

export type AccountsSyncContext = {
  /** The descriptor, and context, of the account a v1 entry names (live-common); throws when the entry holds no key for it. */
  migrateLegacyEntry: (entry: LegacyAccountsSyncEntry) => {
    descriptor: AccountDescriptor;
    context?: AccountSyncContext;
  };
};
