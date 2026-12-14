import type { Account } from "@ledgerhq/types-live";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { AssetGate } from "@domain/entity-account-gate";
import { heldTokenAssetGate } from "../../account/gates";

/** A Stellar asset the account does not hold needs a trustline, as the add-asset flows offer it. */
export default function stellarAssetGate(account: Account, token: TokenCurrency): AssetGate | null {
  return heldTokenAssetGate(account, token);
}
