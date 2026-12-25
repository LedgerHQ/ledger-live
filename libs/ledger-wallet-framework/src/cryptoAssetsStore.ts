import type { CryptoOrTokenCurrencyId } from "@ledgerhq/types-live";
import type { TokenCurrency } from "./types";

export type FrameworkCryptoAssetsStore = {
  findTokenById(tokenId: CryptoOrTokenCurrencyId): Promise<TokenCurrency | undefined>;
  findTokenByAddressInCurrency(
    address: string,
    currencyId: string,
    tokenIdentifier?: string,
  ): Promise<TokenCurrency | undefined>;
  getTokensSyncHash(currencyId: string): Promise<string>;
};

let current: FrameworkCryptoAssetsStore | undefined;

export function setCryptoAssetsStore(store: FrameworkCryptoAssetsStore): void {
  current = store;
}

export function getCryptoAssetsStore(): FrameworkCryptoAssetsStore {
  if (!current) {
    throw new Error(
      "Framework crypto assets store not initialized. Call setCryptoAssetsStore() at bootstrap.",
    );
  }
  return current;
}
