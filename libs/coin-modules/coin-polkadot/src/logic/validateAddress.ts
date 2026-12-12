import type { AddressValidationCurrencyParameters } from "@ledgerhq/coin-module-framework/api/types";
import { isValidAddress } from "../common";

const WESTEND_SS58_PREFIX = 42;
const WESTEND_CURRENCY_IDS = new Set(["westend", "assethub_westend"]);

export async function validateAddress(
  address: string,
  parameters: Partial<AddressValidationCurrencyParameters>,
): Promise<boolean> {
  const isWestend = WESTEND_CURRENCY_IDS.has(parameters.currencyId ?? "");
  return isValidAddress(address) || (isWestend && isValidAddress(address, WESTEND_SS58_PREFIX));
}
