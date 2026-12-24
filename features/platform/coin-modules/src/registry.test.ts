import { createCoinFamilyRegistry, type CoinFamilyEntry } from "./registry";

const familyEntry = (family: string, currencies: string[]): CoinFamilyEntry => ({
  family,
  currencies,
  accountModule: jest.fn(),
});

describe("createCoinFamilyRegistry", () => {
  it("finds the family of a currency without loading its account module", () => {
    const evm = familyEntry("evm", ["ethereum", "polygon"]);
    const registry = createCoinFamilyRegistry([evm, familyEntry("stellar", ["stellar"])]);

    expect(registry.getByCurrency("polygon")).toBe(evm);
    expect(evm.accountModule).not.toHaveBeenCalled();
  });

  it("finds nothing for a currency no family registers", () => {
    const registry = createCoinFamilyRegistry([familyEntry("evm", ["ethereum"])]);

    expect(registry.getByCurrency("solana")).toBeUndefined();
  });

  it("refuses a currency registered by two families", () => {
    expect(() =>
      createCoinFamilyRegistry([
        familyEntry("bitcoin", ["bitcoin", "zcash"]),
        familyEntry("zcash", ["zcash"]),
      ]),
    ).toThrow("Currency zcash of family zcash is already registered by family bitcoin");
  });
});
