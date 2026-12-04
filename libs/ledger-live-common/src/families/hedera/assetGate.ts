import type { HederaAccount } from "@ledgerhq/coin-hedera/types";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { AssetGate } from "@domain/entity-account-gate";
import { isTokenAssociationRequired } from "./utils";

/** The receive-with-association condition of the desktop and mobile Hedera receive flows. */
export default function hederaAssetGate(
  account: HederaAccount,
  token: TokenCurrency,
): AssetGate | null {
  return isTokenAssociationRequired(account, token) ? { type: "activation" } : null;
}
