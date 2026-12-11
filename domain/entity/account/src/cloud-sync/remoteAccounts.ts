import {
  parseAccountDescriptor,
  serializeAccountDescriptor,
} from "@domain/entity-account-descriptor";
import { computeAccountUUID } from "../descriptor/computeAccountUUID";
import type { AccountEntry, RemoteAccountEntry } from "../schema";
import type { AccountUUID } from "../accountUUID";
import { createDistantStateReader } from "./distantState";
import type { AccountSyncContext, AccountsSyncContext } from "./schema";

/** The remote-only accounts to persist, as descriptor strings: Ledger Sync deletes an account an instance forgot. */
export function exportRemoteAccounts(entries: AccountEntry[]): string[] {
  return entries
    .filter(entry => !entry.legacyId && entry.descriptor.purpose === "account")
    .map(entry => serializeAccountDescriptor(entry.descriptor));
}

/** Reads back `exportRemoteAccounts`; an unreadable string is skipped. */
export function importRemoteAccounts(persisted: readonly unknown[]): RemoteAccountEntry[] {
  return persisted.flatMap(raw => {
    if (typeof raw !== "string") return [];
    try {
      const descriptor = parseAccountDescriptor(raw);
      return [{ accountUUID: computeAccountUUID(descriptor), descriptor }];
    } catch {
      return [];
    }
  });
}

/** The accounts a version without `exportRemoteAccounts` failed to import (its `nonImportedAccountInfos` ids), from its cached v1 `accounts` slice. */
export function seedRemoteAccounts(
  cached: unknown,
  nonImportedAccountInfos: unknown,
  ctx: AccountsSyncContext,
): RemoteAccountEntry[] {
  const ids = new Set(
    (Array.isArray(nonImportedAccountInfos) ? nonImportedAccountInfos : []).flatMap(
      (info: unknown) =>
        typeof info === "object" && info !== null && "id" in info && typeof info.id === "string"
          ? [info.id]
          : [],
    ),
  );
  return createDistantStateReader(ctx)(cached)
    .descriptors.filter(({ legacyId }) => legacyId !== undefined && ids.has(legacyId))
    .filter(({ descriptor }) => descriptor.purpose === "account")
    .map(({ accountUUID, descriptor }) => ({ accountUUID, descriptor }));
}

/** The context an `accounts` slice holds for an account, to import it (Aleo: its view key). */
export function accountSyncContextOf(
  distant: unknown,
  accountUUID: AccountUUID,
  ctx: AccountsSyncContext,
): AccountSyncContext | undefined {
  return createDistantStateReader(ctx)(distant).contexts[accountUUID];
}
