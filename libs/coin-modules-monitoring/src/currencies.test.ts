import { hasCryptoCurrencyId } from "@domain/entity-currency-crypto";
import currencies from "./currencies";

describe("monitored currencies", () => {
  it.each(Object.keys(currencies))("%s is a known crypto currency", currencyId => {
    expect(hasCryptoCurrencyId(currencyId)).toBe(true);
  });
});
