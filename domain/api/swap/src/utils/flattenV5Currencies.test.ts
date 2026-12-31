import { describe, expect, it } from "@jest/globals";
import { flattenV5CurrenciesAll, flattenV5CurrenciesToAndFrom } from "./flattenV5Currencies";

describe("flattenV5CurrenciesAll", () => {
  it("returns the unique currency ids of the from and to groups", () => {
    const response = {
      from: [
        { network: "ethereum", supportedCurrencies: ["ethereum", "usdt"] },
        { network: "bitcoin", supportedCurrencies: ["bitcoin"] },
      ],
      to: [{ network: "ethereum", supportedCurrencies: ["usdt", "usdc"] }],
    };

    expect(flattenV5CurrenciesAll(response)).toEqual(["ethereum", "usdt", "bitcoin", "usdc"]);
  });

  it("returns an empty list when there are no groups", () => {
    expect(flattenV5CurrenciesAll({ from: [], to: [] })).toEqual([]);
  });
});

describe("flattenV5CurrenciesToAndFrom", () => {
  it("returns the unique currency ids of the groups", () => {
    const response = {
      currencyGroups: [
        { network: "ethereum", supportedCurrencies: ["ethereum", "usdt"] },
        { network: "polygon", supportedCurrencies: ["usdt", "polygon"] },
      ],
    };

    expect(flattenV5CurrenciesToAndFrom(response)).toEqual(["ethereum", "usdt", "polygon"]);
  });
});
