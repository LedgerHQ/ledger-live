import { MarketAssetAboutSchema, type MarketAssetAbout } from "@domain/entity-market-asset-about";
import type { CurrencyDetailsWire } from "./schema";

const X_PROFILE_URL = "https://x.com/";

const parseLink = (value: string | null | undefined) => {
  const parsed = MarketAssetAboutSchema.shape.website.safeParse(value?.trim() || undefined);
  return parsed.success ? parsed.data : undefined;
};

/**
 * Maps the CVS currency details to the entity, or `null` when the asset has nothing to show.
 * Only https links are kept: an http or malformed link is dropped, not upgraded.
 */
export function transformCurrencyDetails(wire: CurrencyDetailsWire): MarketAssetAbout | null {
  const handle = wire.links?.twitter?.trim();
  const about = {
    description: wire.description?.trim() || undefined,
    website: parseLink(wire.links?.website?.find(Boolean)),
    twitter: handle ? parseLink(`${X_PROFILE_URL}${handle}`) : undefined,
    whitepaper: parseLink(wire.links?.whitepaper),
  };

  const isEmpty = Object.values(about).every(value => value === undefined);
  return isEmpty ? null : MarketAssetAboutSchema.parse(about);
}
