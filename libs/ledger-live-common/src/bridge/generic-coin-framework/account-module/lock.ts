import type { AccountUUID } from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import { createAccountLock } from "@features/platform-coin-modules";
import { fromLegacyAccount, type LegacyAccountIdentity } from "../../../account/accountDescriptor";

const lock = createAccountLock();

/** `undefined` for an account no descriptor can express. */
export function accountUUIDOf(account: LegacyAccountIdentity): AccountUUID | undefined {
  try {
    return computeAccountUUID(fromLegacyAccount(account));
  } catch {
    return undefined;
  }
}

export function underAccountLock<T>(
  accountUUID: AccountUUID | undefined,
  task: () => Promise<T>,
): Promise<T> {
  return accountUUID ? lock.run(accountUUID, task) : task();
}
