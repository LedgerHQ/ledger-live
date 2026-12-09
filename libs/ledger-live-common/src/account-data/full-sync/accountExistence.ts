import type { Account } from "@ledgerhq/types-live";
import { AccountExistenceSchema, type AccountExistence } from "@domain/entity-account-existence";
import { defaultAccountExistence } from "../../account/gates";
import { loadAccountExistenceForFamily } from "../../coin-modules/registry";

/** The `accountExistence` kind of a synced account. */
export async function toAccountExistence(account: Account): Promise<AccountExistence> {
  const familyAccountExistence = await loadAccountExistenceForFamily(account.currency.family);
  return AccountExistenceSchema.parse((familyAccountExistence ?? defaultAccountExistence)(account));
}
