/**
 * With `COIN_TESTER_ACCOUNT_MODULE` set, `currencyId` as the one currency the account module serves,
 * so the scenario syncs, signs and broadcasts through it. None otherwise.
 */
export function accountModuleCurrencies(currencyId: string): string[] {
  return process.env.COIN_TESTER_ACCOUNT_MODULE ? [currencyId] : [];
}
