import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import { getMainAccount } from "../../../account";
import { isListedAccountModuleCurrency } from "./config";
import { isUtxoAccount } from "./host";

/** Whether an account syncs, signs and broadcasts through the account module. */
export function usesAccountModule(currency: CryptoCurrency, xpub?: string): boolean {
  return isUtxoAccount(currency, xpub) || isListedAccountModuleCurrency(currency);
}

function usesAccountModuleFor(account: AccountLike, parentAccount?: Account | null): boolean {
  const main = getMainAccount(account, parentAccount ?? undefined);
  return usesAccountModule(main.currency, main.xpub);
}

/** Calls `viaModule` for an account the account module serves, `viaBridge` otherwise. */
export function routeByAccount<
  A extends { account: AccountLike; parentAccount?: Account | null },
  R,
>(viaBridge: (args: A) => R, viaModule: (args: A) => R): (args: A) => R {
  return args =>
    usesAccountModuleFor(args.account, args.parentAccount) ? viaModule(args) : viaBridge(args);
}

/** The same as `routeByAccount`, for a function that takes the account first. */
export function routeByFirstAccount<T extends unknown[], R>(
  viaBridge: (account: Account, ...rest: T) => R,
  viaModule: (account: Account, ...rest: T) => R,
): (account: Account, ...rest: T) => R {
  return (account, ...rest) =>
    usesAccountModule(account.currency, account.xpub)
      ? viaModule(account, ...rest)
      : viaBridge(account, ...rest);
}
