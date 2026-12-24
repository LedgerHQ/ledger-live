import type { AccountModuleApi } from "@ledgerhq/account-module-framework";
import type { CoinSignerPort } from "./signer";

export type CoinFamilyEntry = {
  readonly family: string;
  readonly currencies: readonly string[];
  readonly accountModule: () => Promise<AccountModuleApi>;
  readonly signer?: () => Promise<CoinSignerPort>;
};

export type CoinFamilyRegistry = {
  getByCurrency(currencyId: string): CoinFamilyEntry | undefined;
};

export function createCoinFamilyRegistry(entries: readonly CoinFamilyEntry[]): CoinFamilyRegistry {
  const byCurrency = new Map<string, CoinFamilyEntry>();
  for (const entry of entries) {
    for (const currencyId of entry.currencies) {
      const registered = byCurrency.get(currencyId);
      if (registered) {
        throw new Error(
          `Currency ${currencyId} of family ${entry.family} is already registered by family ${registered.family}`,
        );
      }
      byCurrency.set(currencyId, entry);
    }
  }
  return { getByCurrency: currencyId => byCurrency.get(currencyId) };
}
