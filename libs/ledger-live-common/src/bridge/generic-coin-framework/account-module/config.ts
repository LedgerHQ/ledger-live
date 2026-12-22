import type { CryptoCurrency } from "@domain/entity-currency-crypto";

const FAMILIES_ROUTED_BY_CURRENCY = new Set(["bitcoin"]);

const noCurrency = (): readonly string[] => [];

let readListedCurrencyIds = noCurrency;

/** Sets how the listed currency ids are read: on each use, so a change of the list applies at once. */
export function setAccountModuleCurrencies(read: () => readonly string[]): void {
  readListedCurrencyIds = read;
}

/** Whether the methods of the currency's generic bridge may go through the account module. */
export function isListedAccountModuleCurrency(currency: CryptoCurrency): boolean {
  return readListedCurrencyIds().includes(currency.id);
}

/** Whether the currency leaves its family's legacy bridge, alone, for the generic one. */
export function isAccountModuleCurrency(currency: CryptoCurrency): boolean {
  return (
    FAMILIES_ROUTED_BY_CURRENCY.has(currency.family) && isListedAccountModuleCurrency(currency)
  );
}
