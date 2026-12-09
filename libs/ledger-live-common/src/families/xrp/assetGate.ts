import type { Account } from "@ledgerhq/types-live";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { AssetGate } from "@domain/entity-account-gate";
import { enabledXrpTokenStandards, heldXrpTokenIds, standardOf } from "./tokens";

/** A token of an enabled standard the account does not hold needs an activation; any other token has no gate, as the app offers none. */
export default function xrpAssetGate(account: Account, token: TokenCurrency): AssetGate | null {
  const standard = standardOf(enabledXrpTokenStandards(account.currency.id), token);
  if (!standard) return null;
  return heldXrpTokenIds(account).has(token.id) ? null : { type: "activation" };
}
