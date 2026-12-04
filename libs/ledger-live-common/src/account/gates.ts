import type { Account } from "@ledgerhq/types-live";
import type { AccountExistence } from "@domain/entity-account-existence";
import type { AssetGate } from "@domain/entity-account-gate";
import type { TokenCurrency } from "@domain/entity-currency-token";

/** Scan's `Account.used`. */
export function defaultAccountExistence(account: Account): AccountExistence {
  return { used: account.used };
}

/** Activated once the account holds the token, as the Stellar and Algorand add-asset selectors decide from `subAccounts`. */
export function heldTokenAssetGate(account: Account, token: TokenCurrency): AssetGate | null {
  const isHeld = account.subAccounts?.some(sub => sub.token.id === token.id);
  return isHeld ? null : { type: "activation" };
}
