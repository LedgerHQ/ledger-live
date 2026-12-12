import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { fileCoinConfig } from "../families/filecoin/config";
import { coinModuleLoaders } from "../coin-modules/loaders";
import { registerCoinModules, resetCoinModulesForTests } from "../coin-modules/registry";
import { clearBridgeCache, getAccountBridge } from ".";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";

// The shipped family list does not hold Filecoin yet, so this file lists it.
jest.mock("./generic-coin-framework/genericCoinFrameworkFamilies", () => ({
  ...jest.requireActual("./generic-coin-framework/genericCoinFrameworkFamilies"),
  isGenericCoinFrameworkFamily: (family: string) => family === "filecoin",
}));

const KEY = "config_filecoin_generic_bridge";
const account = genAccount("filecoin-gate", { currency: getCryptoCurrencyById("filecoin") });

// Filecoin's legacy currency bridge has no preload, so the account bridge tells the routes apart:
// the legacy transaction carries a method, the generic one does not.
const isGeneric = async () =>
  !("method" in (await getAccountBridge(account)).createTransaction(account));

const setKey = (value: boolean | undefined) => {
  LiveConfig.setOverride(KEY, value);
  clearBridgeCache("filecoin");
};

describe("generic coin-framework routing gate (Filecoin)", () => {
  beforeAll(() => {
    LiveConfig.setConfig(fileCoinConfig);
    resetCoinModulesForTests();
    registerCoinModules(coinModuleLoaders.filter(l => l.family === "filecoin"));
  });

  afterAll(() => {
    LiveConfig.setOverride(KEY, undefined);
    resetCoinModulesForTests();
    clearBridgeCache();
  });

  test("ships defaulting to the legacy bridge, with no override set", async () => {
    setKey(undefined);

    expect(fileCoinConfig[KEY].default).toBe(false);
    expect(await isGeneric()).toBe(false);
  });

  test("keeps Filecoin on the legacy bridge while the key is off", async () => {
    setKey(false);

    expect(await isGeneric()).toBe(false);
  });

  test("routes Filecoin through the generic bridge once the key is on", async () => {
    setKey(true);

    expect(await isGeneric()).toBe(true);
  });

  test("returns to the legacy bridge when the key is turned back off", async () => {
    setKey(true);
    await getAccountBridge(account);

    setKey(false);

    expect(await isGeneric()).toBe(false);
  });
});
