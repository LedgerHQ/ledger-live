import type { Account } from "@ledgerhq/types-live";
import type { AccountExistence } from "@domain/entity-account-existence";

/** Used by the Kaspa scan rule (an operation, as its shape sets `used`): a sync also counts a balance. */
export default function kaspaAccountExistence(account: Account): AccountExistence {
  return { used: account.operations.length > 0 };
}
