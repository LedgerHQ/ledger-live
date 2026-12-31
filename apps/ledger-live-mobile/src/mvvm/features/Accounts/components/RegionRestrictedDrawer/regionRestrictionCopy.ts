import { urls } from "~/utils/urls";

type RegionRestrictionCopy = { descriptionKey: string; learnMoreUrl: string };

const GENERIC_COPY: RegionRestrictionCopy = {
  descriptionKey: "errors.CurrencyRegionRestrictedError.description",
  learnMoreUrl: urls.errors.AddressesSanctionedError,
};

const COPY_BY_CURRENCY_ID: Record<string, RegionRestrictionCopy> = {
  adi: {
    descriptionKey: "errors.CurrencyRegionRestrictedError.adi.description",
    learnMoreUrl: urls.adiGeoRestriction,
  },
};

export const getRegionRestrictionCopy = (currencyId?: string | null): RegionRestrictionCopy =>
  (currencyId != null && COPY_BY_CURRENCY_ID[currencyId]) || GENERIC_COPY;
