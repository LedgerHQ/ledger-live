import type { Balance } from "@ledgerhq/coin-module-framework/api/types";
import type { ZcashContext } from "../config";
import { fetchAddressBalance } from "../network/explorer";

/**
 * Confirmed transparent balance of one address (`address/{a}/balance`), as in coin-bitcoin.
 * Shielded funds are not an address's: they belong to the account layer (ADR-064).
 */
export async function getBalance(
  context: ZcashContext,
  currencyId: string,
  address: string,
): Promise<Balance[]> {
  const config = await context.config(currencyId);
  const value = await fetchAddressBalance(config, currencyId, address);
  return [{ value, asset: { type: "native" }, pool: "transparent" }];
}
