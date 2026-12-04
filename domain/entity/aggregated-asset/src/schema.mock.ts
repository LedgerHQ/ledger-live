import type { z } from "zod";
import { CryptoAssetMetaSchema } from "./schema";
import type { CryptoAssetMeta } from "./types";

export function mockCryptoAssetMeta(
  overrides?: Partial<z.input<typeof CryptoAssetMetaSchema>>,
): CryptoAssetMeta {
  return CryptoAssetMetaSchema.parse({
    id: "urn:crypto:meta-currency:ethereum",
    ticker: "ETH",
    name: "Ethereum",
    assetsIds: { ethereum: "ethereum" },
    ...overrides,
  });
}
