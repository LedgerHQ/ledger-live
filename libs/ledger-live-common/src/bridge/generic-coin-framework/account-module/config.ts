import type { CryptoCurrency } from "@domain/entity-currency-crypto";

/**
 * The families whose currencies can leave their legacy bridge one by one for the generic bridge,
 * where the account module serves accounts keyed on an extended public key.
 */
const FAMILIES_ROUTED_BY_CURRENCY = new Set(["bitcoin"]);

let listedCurrencies: () => readonly string[] = () => [];

/**
 * Sets where the currencies served by the account module are read: the app passes the
 * `accountModuleAccountSource` feature flag. None until then.
 */
export function setAccountModuleCurrencies(read: () => readonly string[]): void {
  listedCurrencies = read;
}

/**
 * Whether a currency is listed for the account module. A listed currency of a generic-bridge
 * family syncs, signs and broadcasts through the account module.
 */
export function isListedAccountModuleCurrency(currency: CryptoCurrency): boolean {
  return listedCurrencies().includes(currency.id);
}

/**
 * Whether a currency of a family that otherwise stays on its legacy bridge goes through the generic
 * bridge. Read on every call, but a bridge already built stays cached until `clearBridgeCache`.
 */
export function isAccountModuleCurrency(currency: CryptoCurrency): boolean {
  return (
    FAMILIES_ROUTED_BY_CURRENCY.has(currency.family) && isListedAccountModuleCurrency(currency)
  );
}
