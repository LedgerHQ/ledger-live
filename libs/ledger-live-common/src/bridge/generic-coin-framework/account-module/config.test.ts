import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  isAccountModuleCurrency,
  isListedAccountModuleCurrency,
  setAccountModuleCurrencies,
} from "./config";

const LITECOIN = getCryptoCurrencyById("litecoin");
const BITCOIN = getCryptoCurrencyById("bitcoin");
const ETHEREUM = getCryptoCurrencyById("ethereum");
const POLYGON = getCryptoCurrencyById("polygon");

describe("account module currencies", () => {
  it("lists no currency when the host gives no list", () => {
    expect(isListedAccountModuleCurrency(LITECOIN)).toBe(false);
    expect(isAccountModuleCurrency(LITECOIN)).toBe(false);
  });

  describe("with a list", () => {
    afterEach(() => setAccountModuleCurrencies(() => []));

    it("reports only the listed currency of a family", () => {
      setAccountModuleCurrencies(() => ["litecoin", "ethereum"]);

      expect(isListedAccountModuleCurrency(LITECOIN)).toBe(true);
      expect(isListedAccountModuleCurrency(BITCOIN)).toBe(false);
      expect(isListedAccountModuleCurrency(ETHEREUM)).toBe(true);
      expect(isListedAccountModuleCurrency(POLYGON)).toBe(false);
    });

    it("takes only a bitcoin-family currency out of its family's bridge", () => {
      setAccountModuleCurrencies(() => ["litecoin", "ethereum"]);

      expect(isAccountModuleCurrency(LITECOIN)).toBe(true);
      expect(isAccountModuleCurrency(ETHEREUM)).toBe(false);
    });

    it("follows the list as it changes", () => {
      let listed = ["litecoin"];
      setAccountModuleCurrencies(() => listed);
      expect(isListedAccountModuleCurrency(LITECOIN)).toBe(true);

      listed = [];
      expect(isListedAccountModuleCurrency(LITECOIN)).toBe(false);
    });
  });
});
