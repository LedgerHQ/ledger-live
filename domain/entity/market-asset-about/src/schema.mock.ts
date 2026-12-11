import type { z } from "zod";
import { MarketAssetAboutSchema } from "./schema";
import type { MarketAssetAbout } from "./types";

type MarketAssetAboutOverrides = Partial<z.input<typeof MarketAssetAboutSchema>>;

export function mockMarketAssetAbout(overrides: MarketAssetAboutOverrides = {}): MarketAssetAbout {
  return MarketAssetAboutSchema.parse({
    description:
      "Bitcoin is the world's first decentralized cryptocurrency, created in 2009 by the pseudonymous Satoshi Nakamoto.",
    website: "https://bitcoin.org",
    twitter: "https://x.com/bitcoin",
    whitepaper: "https://bitcoin.org/bitcoin.pdf",
    ...overrides,
  });
}
