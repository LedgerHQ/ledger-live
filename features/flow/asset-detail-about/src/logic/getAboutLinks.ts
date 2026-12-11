import type { MarketAssetAbout } from "@domain/entity-market-asset-about";

export type AboutLinkId = "website" | "twitter" | "whitepaper";

export type AboutLink = Readonly<{ id: AboutLinkId; url: string }>;

const LINK_IDS = ["website", "twitter", "whitepaper"] as const satisfies readonly AboutLinkId[];
export function getAboutLinks(about: MarketAssetAbout): AboutLink[] {
  return LINK_IDS.flatMap(id => {
    const url = about[id];
    return url ? [{ id, url }] : [];
  });
}
