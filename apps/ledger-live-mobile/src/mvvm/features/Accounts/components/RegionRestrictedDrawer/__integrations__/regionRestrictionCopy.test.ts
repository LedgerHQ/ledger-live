import { urls } from "~/utils/urls";
import { getRegionRestrictionCopy } from "../regionRestrictionCopy";

describe("getRegionRestrictionCopy", () => {
  it("gives ADI its own description and article", () => {
    expect(getRegionRestrictionCopy("adi")).toEqual({
      descriptionKey: "errors.CurrencyRegionRestrictedError.adi.description",
      learnMoreUrl: urls.adiGeoRestriction,
    });
    expect(urls.adiGeoRestriction).toBe("https://support.ledger.com/article/adi-chain");
  });

  it.each([undefined, null, "hyperliquid"])(
    "keeps the generic text and sanctions article for %s",
    currencyId => {
      expect(getRegionRestrictionCopy(currencyId)).toEqual({
        descriptionKey: "errors.CurrencyRegionRestrictedError.description",
        learnMoreUrl: urls.errors.AddressesSanctionedError,
      });
    },
  );
});
