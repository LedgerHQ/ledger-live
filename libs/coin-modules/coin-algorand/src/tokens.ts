import type { TokenCurrencyId } from "@ledgerhq/types-live";
export const addPrefixToken = (tokenId: string) => `algorand/asa/${tokenId}`;

export const extractTokenId = (tokenId: TokenCurrencyId) => {
  return tokenId.split("/")[2];
};
