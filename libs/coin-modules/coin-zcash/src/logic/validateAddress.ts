import { isValidZcashAddress } from "./utils/address";

export { isValidZcashAddress };

/**
 * The `CurrencyBridge` entry point (see bridge/index.ts). The network comes
 * from `parameters.currencyId`, mainnet when absent.
 */
export async function validateAddress(
  address: string,
  parameters?: Partial<{ currencyId: string; networkId: number }>,
): Promise<boolean> {
  return isValidZcashAddress(address, parameters?.currencyId ?? "zcash");
}
