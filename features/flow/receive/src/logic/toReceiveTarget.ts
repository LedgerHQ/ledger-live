import {
  AccountIdSchema,
  accountsSlice,
  type AccountsState,
  type LooseAnyAccountId,
} from "@domain/entity-account";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import type { ReceiveTarget } from "../types";

const { selectAccountUUIDByLegacyId } = accountsSlice.getSelectors();

/**
 * Where to receive `assetId`, from the legacy id of a main account (a token account gives its
 * `parentId`); `undefined` until the account model holds the account.
 */
export function toReceiveTarget(
  accounts: AccountsState,
  legacyAccountId: LooseAnyAccountId,
  assetId: CryptoOrTokenCurrencyId,
): ReceiveTarget | undefined {
  const legacyId = AccountIdSchema.safeParse(legacyAccountId);
  if (!legacyId.success) return undefined;
  const accountUUID = selectAccountUUIDByLegacyId(accounts, legacyId.data);
  return accountUUID && { accountUUID, assetId };
}
