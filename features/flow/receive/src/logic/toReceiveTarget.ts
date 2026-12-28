import {
  AccountIdSchema,
  AccountUUIDSchema,
  accountsSlice,
  type AccountsState,
} from "@domain/entity-account";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import type { ReceiveTarget } from "../types";

const { selectAccountEntry, selectAccountUUIDByLegacyId } = accountsSlice.getSelectors();

export function findReceiveAccountEntry(accounts: AccountsState, id: string) {
  const uuid = AccountUUIDSchema.safeParse(id);
  if (uuid.success) return selectAccountEntry(accounts, uuid.data);
  const legacyId = AccountIdSchema.safeParse(id);
  if (!legacyId.success) return undefined;
  const accountUUID = selectAccountUUIDByLegacyId(accounts, legacyId.data);
  return accountUUID && selectAccountEntry(accounts, accountUUID);
}

export function toReceiveTarget(
  accounts: AccountsState,
  accountId: string,
  assetId: CryptoOrTokenCurrencyId,
): ReceiveTarget | undefined {
  const entry = findReceiveAccountEntry(accounts, accountId);
  return entry && { accountUUID: entry.accountUUID, assetId };
}
