import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { isListedAccountModuleCurrency } from "./config";
import { bindAccountModule, isUtxoAccount, type BoundAccountModule } from "./host";

/** Whether an account syncs, signs and broadcasts through the account module. */
export function usesAccountModule(currency: CryptoCurrency, xpub?: string): boolean {
  return isUtxoAccount(currency, xpub) || isListedAccountModuleCurrency(currency);
}

/** The account module bound to an account it serves, `undefined` for an account on the coin module. */
export async function accountModuleOf(
  account: Account,
  kind: string,
  bridgeApi: Parameters<typeof bindAccountModule>[2],
): Promise<BoundAccountModule | undefined> {
  return usesAccountModule(account.currency, account.xpub)
    ? bindAccountModule(account, kind, bridgeApi)
    : undefined;
}
