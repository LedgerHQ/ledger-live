import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { bitcoinConfig } from "../families/bitcoin/config";
import { accountModuleConfig } from "./generic-coin-framework/account-module/config";
import { coinModuleLoaders } from "../coin-modules/loaders";
import { registerCoinModules, resetCoinModulesForTests } from "../coin-modules/registry";
import { clearBridgeCache, getAccountBridgeByFamily, getCurrencyBridge } from ".";

const KEY = "config_generic_account_module";
const BITCOIN = getCryptoCurrencyById("bitcoin");
const LITECOIN = getCryptoCurrencyById("litecoin");
const accountIdOf = (currencyId: string) => `js:2:${currencyId}:xpub6Cfake:native_segwit`;

const route = (currencies: string[] | undefined) => {
  LiveConfig.setOverride(KEY, currencies === undefined ? undefined : { currencies });
  clearBridgeCache("bitcoin");
};

describe("account module routing, one currency at a time", () => {
  beforeAll(() => {
    LiveConfig.setConfig({ ...bitcoinConfig, ...accountModuleConfig });
    resetCoinModulesForTests();
    registerCoinModules(coinModuleLoaders.filter(l => l.family === "bitcoin"));
  });

  afterAll(() => {
    LiveConfig.setOverride(KEY, undefined);
    resetCoinModulesForTests();
    clearBridgeCache();
  });

  test("serves every bitcoin-family currency from the family's bridges by default", async () => {
    route(undefined);

    expect(await getCurrencyBridge(LITECOIN)).toBe(await getCurrencyBridge(BITCOIN));
    expect(await getAccountBridgeByFamily("bitcoin", accountIdOf("litecoin"))).toBe(
      await getAccountBridgeByFamily("bitcoin", accountIdOf("bitcoin")),
    );
  });

  test("gives a listed currency its own bridges, and leaves the others on the family's", async () => {
    route(["litecoin"]);

    const legacyCurrencyBridge = await getCurrencyBridge(BITCOIN);
    const legacyAccountBridge = await getAccountBridgeByFamily("bitcoin", accountIdOf("bitcoin"));

    expect(await getCurrencyBridge(LITECOIN)).not.toBe(legacyCurrencyBridge);
    expect(await getAccountBridgeByFamily("bitcoin", accountIdOf("litecoin"))).not.toBe(
      legacyAccountBridge,
    );
    expect(await getAccountBridgeByFamily("bitcoin")).toBe(legacyAccountBridge);
  });

  test("drops the currency's bridges with the family's cache", async () => {
    route(["litecoin"]);
    const routed = await getCurrencyBridge(LITECOIN);

    route(undefined);

    expect(await getCurrencyBridge(LITECOIN)).not.toBe(routed);
    expect(await getCurrencyBridge(LITECOIN)).toBe(await getCurrencyBridge(BITCOIN));
  });
});
