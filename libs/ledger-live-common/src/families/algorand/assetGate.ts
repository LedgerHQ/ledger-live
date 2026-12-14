import type { Account } from "@ledgerhq/types-live";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { AssetGate } from "@domain/entity-account-gate";
import { heldTokenAssetGate } from "../../account/gates";

/** An ASA the account does not hold needs an opt-in, as the opt-in flows offer it. */
export default function algorandAssetGate(
  account: Account,
  token: TokenCurrency,
): AssetGate | null {
  return heldTokenAssetGate(account, token);
}
