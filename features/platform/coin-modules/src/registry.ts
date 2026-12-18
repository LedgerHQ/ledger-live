import type { AccountModuleApi, AccountTypes } from "@ledgerhq/account-module-framework";
import type { CoinSignerPort } from "./signer";

export type CoinFamilyEntry<T extends AccountTypes = AccountTypes> = {
  readonly family: string;
  readonly currencies: readonly string[];
  readonly accountModule: () => Promise<AccountModuleApi<T>>;
  readonly signer?: () => Promise<CoinSignerPort>;
};

export type CoinFamilyRegistry = {
  register(entry: CoinFamilyEntry): void;
  getByCurrency(currencyId: string): CoinFamilyEntry | undefined;
  getByFamily(family: string): CoinFamilyEntry | undefined;
  hasCurrency(currencyId: string): boolean;
  list(): readonly CoinFamilyEntry[];
};

/**
 * In-memory coin-family registry decoupling Wallet API and account-data sources from
 * `libs/ledger-live-common` and legacy `types-live` bridge types.
 */
export function createCoinFamilyRegistry(
  initialEntries: readonly CoinFamilyEntry[] = [],
): CoinFamilyRegistry {
  const byFamily = new Map<string, CoinFamilyEntry>();
  const byCurrency = new Map<string, CoinFamilyEntry>();

  const register = (entry: CoinFamilyEntry) => {
    byFamily.set(entry.family, entry);
    for (const currencyId of entry.currencies) {
      byCurrency.set(currencyId, entry);
    }
  };

  for (const entry of initialEntries) {
    register(entry);
  }

  return {
    register,
    getByCurrency: currencyId => byCurrency.get(currencyId),
    getByFamily: family => byFamily.get(family),
    hasCurrency: currencyId => byCurrency.has(currencyId),
    list: () => [...byFamily.values()],
  };
}
