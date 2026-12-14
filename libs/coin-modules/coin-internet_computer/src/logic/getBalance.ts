import type { AssetInfo, Balance } from "@ledgerhq/coin-module-framework/api/index";
import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { queryBalance } from "../network/api";

export const NATIVE_ASSET: AssetInfo = { type: "native" };

/** The account's liquid ICP. Neuron stakes are held in governance subaccounts, not here. */
export async function getBalance(
  host: string,
  address: string,
  logger: Logger,
): Promise<Balance[]> {
  const value = await queryBalance(host, address, logger);
  if (value === undefined) throw new Error("[ICP](getBalance) Balance query failed");
  return [{ value, asset: NATIVE_ASSET }];
}
