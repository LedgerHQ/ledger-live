import { z } from "zod";
import {
  accountDescriptorKey,
  parseAccountDescriptor,
  serializeAccountDescriptor,
  type AccountDescriptor,
} from "@domain/entity-account-descriptor";
import { asDerivationMode } from "@ledgerhq/ledger-wallet-framework/derivation";
import { decodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { Account } from "@ledgerhq/types-live";
import {
  accountDescriptorSchema as legacyAccountEntrySchema,
  type AccountDescriptor as LegacyAccountEntry,
} from "./schema";

/** Wire format v2 of the accounts slice: serialized `@domain/entity-account-descriptor` strings. */
export const accountDescriptorsStateSchema = z.object({
  descriptors: z.array(z.unknown()),
  /** v1 entries no instance could turn into a descriptor yet, carried verbatim until one does. */
  unmigrated: z.array(z.unknown()).optional(),
});

export type AccountDescriptorsState = z.infer<typeof accountDescriptorsStateSchema>;

/** Accepts the v1 array, which is migrated on the next push, and the v2 object. */
export const accountsDistantStateSchema = z.union([
  z.array(legacyAccountEntrySchema),
  accountDescriptorsStateSchema,
]);

export type AccountsDistantState = LegacyAccountEntry[] | AccountDescriptorsState;

/** The legacy account fields a descriptor is computed from. `Account` satisfies it. */
export type AccountIdentity = Pick<
  Account,
  "id" | "derivationMode" | "index" | "xpub" | "freshAddress" | "seedIdentifier"
> & { currency: Pick<Account["currency"], "id"> };

export type ToDescriptor = (account: AccountIdentity) => AccountDescriptor;

export type SyncedAccount =
  | { key: string; descriptor: AccountDescriptor; serialized: string; legacyId?: string }
  /** `raw` is the entry as read, unknown fields included, written back as is. */
  | { key: string; legacy: LegacyAccountEntry; raw: unknown; legacyId: string };

export type ReadAccountsState = {
  accounts: SyncedAccount[];
  isLegacy: boolean;
  /** Entries this version cannot read, kept verbatim: a future descriptor version, a corrupt entry. */
  foreignDescriptors: unknown[];
  foreignUnmigrated: unknown[];
  /** Fields of the v2 object written by a newer version, kept verbatim. */
  rest: Record<string, unknown>;
};

export const legacyKey = (id: string) => `legacy:${id}`;

/** The identity a v1 entry holds: its xpub or address is the 4th field of its id. */
export function legacyEntryIdentity(entry: LegacyAccountEntry): AccountIdentity {
  return {
    id: entry.id,
    currency: { id: entry.currencyId },
    derivationMode: asDerivationMode(entry.derivationMode),
    index: entry.index,
    freshAddress: entry.freshAddress,
    seedIdentifier: entry.seedIdentifier,
    xpub: decodeAccountId(entry.id).xpubOrAddress,
  };
}

function fromDescriptor(descriptor: AccountDescriptor, legacyId?: string): SyncedAccount {
  return {
    key: accountDescriptorKey(descriptor),
    descriptor,
    serialized: serializeAccountDescriptor(descriptor),
    ...(legacyId !== undefined && { legacyId }),
  };
}

function migrateLegacyEntry(
  toDescriptor: ToDescriptor,
  entry: LegacyAccountEntry,
  raw: unknown,
): SyncedAccount {
  try {
    return fromDescriptor(toDescriptor(legacyEntryIdentity(entry)), entry.id);
  } catch {
    return { key: legacyKey(entry.id), legacy: entry, raw, legacyId: entry.id };
  }
}

function readDescriptor(raw: unknown): SyncedAccount | undefined {
  if (typeof raw !== "string") return undefined;
  try {
    const descriptor = parseAccountDescriptor(raw);
    return { key: accountDescriptorKey(descriptor), descriptor, serialized: raw };
  } catch {
    return undefined;
  }
}

/** Reads either wire format into one list; the hooks get the raw JSON, so nothing here trusts the schema's output. */
export function readAccountsState(toDescriptor: ToDescriptor, raw: unknown): ReadAccountsState {
  const state: ReadAccountsState = {
    accounts: [],
    isLegacy: false,
    foreignDescriptors: [],
    foreignUnmigrated: [],
    rest: {},
  };
  if (Array.isArray(raw)) {
    state.isLegacy = true;
    for (const item of raw) {
      const entry = legacyAccountEntrySchema.safeParse(item);
      if (entry.success) state.accounts.push(migrateLegacyEntry(toDescriptor, entry.data, item));
    }
    return state;
  }
  const parsed = accountDescriptorsStateSchema.safeParse(raw);
  if (!parsed.success || typeof raw !== "object" || raw === null) return state;
  const {
    descriptors: _descriptors,
    unmigrated: _unmigrated,
    ...rest
  } = raw as Record<string, unknown>;
  state.rest = rest;
  for (const item of parsed.data.descriptors) {
    const account = readDescriptor(item);
    if (account) state.accounts.push(account);
    else state.foreignDescriptors.push(item);
  }
  for (const item of parsed.data.unmigrated ?? []) {
    const entry = legacyAccountEntrySchema.safeParse(item);
    if (entry.success) state.accounts.push(migrateLegacyEntry(toDescriptor, entry.data, item));
    else state.foreignUnmigrated.push(item);
  }
  return state;
}

/** The v2 slice holding these descriptors. */
export function descriptorsStateOf(descriptors: AccountDescriptor[]): AccountDescriptorsState {
  return { descriptors: descriptors.map(descriptor => serializeAccountDescriptor(descriptor)) };
}
