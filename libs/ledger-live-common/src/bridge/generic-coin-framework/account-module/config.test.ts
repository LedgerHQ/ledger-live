import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import {
  accountModuleConfig,
  isAccountModuleCurrency,
  isListedAccountModuleCurrency,
} from "./config";

const KEY = "config_generic_account_module";

describe("isAccountModuleCurrency", () => {
  beforeAll(() => {
    LiveConfig.setConfig(accountModuleConfig);
  });

  afterEach(() => {
    LiveConfig.setOverride(KEY, undefined);
  });

  it("routes no currency by default", () => {
    expect(isAccountModuleCurrency(getCryptoCurrencyById("litecoin"))).toBe(false);
  });

  it("routes a listed bitcoin-family currency, and only that one", () => {
    LiveConfig.setOverride(KEY, { currencies: ["litecoin"] });

    expect(isAccountModuleCurrency(getCryptoCurrencyById("litecoin"))).toBe(true);
    expect(isAccountModuleCurrency(getCryptoCurrencyById("bitcoin"))).toBe(false);
  });

  it("ignores a listed currency of another family", () => {
    LiveConfig.setOverride(KEY, { currencies: ["stellar"] });

    expect(isAccountModuleCurrency(getCryptoCurrencyById("stellar"))).toBe(false);
  });

  it("routes nothing when the value is malformed", () => {
    LiveConfig.setOverride(KEY, { currencies: "litecoin" });

    expect(isAccountModuleCurrency(getCryptoCurrencyById("litecoin"))).toBe(false);
  });
});

describe("isListedAccountModuleCurrency", () => {
  beforeAll(() => {
    LiveConfig.setConfig(accountModuleConfig);
  });

  afterEach(() => {
    LiveConfig.setOverride(KEY, undefined);
  });

  it("lists no currency by default", () => {
    expect(isListedAccountModuleCurrency(getCryptoCurrencyById("stellar"))).toBe(false);
  });

  it("lists a currency of any family, and only that one", () => {
    LiveConfig.setOverride(KEY, { currencies: ["stellar"] });

    expect(isListedAccountModuleCurrency(getCryptoCurrencyById("stellar"))).toBe(true);
    expect(isListedAccountModuleCurrency(getCryptoCurrencyById("tezos"))).toBe(false);
  });
});
