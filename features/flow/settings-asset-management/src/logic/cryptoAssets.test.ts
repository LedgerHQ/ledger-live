import { cryptoAssetUnitId, findCryptoAssetUnit, toCryptoAsset } from "./cryptoAssets";

const btc = { code: "BTC", magnitude: 8 };
const sat = { code: "sat", magnitude: 0 };
const bitcoin = { id: "bitcoin", name: "Bitcoin", ticker: "BTC", units: [btc, sat] };

describe("toCryptoAsset", () => {
  it("gives the asset its confirmations within the limits and its units", () => {
    expect(toCryptoAsset(bitcoin, { confirmationsNb: 3, unit: sat }, { min: 1, max: 6 })).toEqual({
      id: "bitcoin",
      name: "Bitcoin",
      ticker: "BTC",
      confirmations: { value: 3, min: 1, max: 6 },
      units: [
        { id: "8", code: "BTC" },
        { id: "0", code: "sat" },
      ],
      unitId: "0",
    });
  });

  it("leaves out the confirmations without limits", () => {
    const asset = toCryptoAsset(bitcoin, { confirmationsNb: 0, unit: btc });

    expect(asset).not.toHaveProperty("confirmations");
    expect(asset.unitId).toBe("8");
    expect(toCryptoAsset(bitcoin, { confirmationsNb: 0, unit: btc }, null)).toEqual(asset);
  });
});

describe("findCryptoAssetUnit", () => {
  it("finds the unit of the currency from its id", () => {
    expect(findCryptoAssetUnit(bitcoin, cryptoAssetUnitId(sat))).toBe(sat);
  });

  it("finds nothing for an unknown id", () => {
    expect(findCryptoAssetUnit(bitcoin, "4")).toBeUndefined();
  });
});
