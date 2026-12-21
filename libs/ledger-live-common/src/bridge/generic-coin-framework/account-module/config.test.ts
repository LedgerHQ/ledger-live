import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  isAccountModuleCurrency,
  isListedAccountModuleCurrency,
  setAccountModuleCurrencies,
} from "./config";

afterEach(() => {
  setAccountModuleCurrencies(() => []);
});

describe("isAccountModuleCurrency", () => {
  it("routes no currency by default", () => {
    expect(isAccountModuleCurrency(getCryptoCurrencyById("litecoin"))).toBe(false);
  });

  it("routes a listed bitcoin-family currency, and only that one", () => {
    setAccountModuleCurrencies(() => ["litecoin"]);

    expect(isAccountModuleCurrency(getCryptoCurrencyById("litecoin"))).toBe(true);
    expect(isAccountModuleCurrency(getCryptoCurrencyById("bitcoin"))).toBe(false);
  });

  it("ignores a listed currency of another family", () => {
    setAccountModuleCurrencies(() => ["stellar"]);

    expect(isAccountModuleCurrency(getCryptoCurrencyById("stellar"))).toBe(false);
  });
});

describe("isListedAccountModuleCurrency", () => {
  it("lists no currency by default", () => {
    expect(isListedAccountModuleCurrency(getCryptoCurrencyById("stellar"))).toBe(false);
  });

  it("lists a currency of any family, and only that one", () => {
    setAccountModuleCurrencies(() => ["stellar"]);

    expect(isListedAccountModuleCurrency(getCryptoCurrencyById("stellar"))).toBe(true);
    expect(isListedAccountModuleCurrency(getCryptoCurrencyById("tezos"))).toBe(false);
  });

  it("reads the list on every call", () => {
    let currencies = ["stellar"];
    setAccountModuleCurrencies(() => currencies);
    currencies = [];

    expect(isListedAccountModuleCurrency(getCryptoCurrencyById("stellar"))).toBe(false);
  });
});
