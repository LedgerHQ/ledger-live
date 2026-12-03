import { getEnv } from "@ledgerhq/live-env";

export function isNFTActive(currencyId: string | undefined | null): boolean {
  return !!currencyId && getEnv("NFT_CURRENCIES").includes(currencyId);
}
