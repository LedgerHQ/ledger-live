import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { multiversxConfig } from "../families/multiversx/config";
import { coinModuleLoaders } from "../coin-modules/loaders";
import { registerCoinModules, resetCoinModulesForTests } from "../coin-modules/registry";
import { clearBridgeCache, getAccountBridgeByFamily } from ".";

// The shipped family list does not hold MultiversX yet, so this file lists it.
jest.mock("./generic-coin-framework/genericCoinFrameworkFamilies", () => {
  return {
    ...jest.requireActual("./generic-coin-framework/genericCoinFrameworkFamilies"),
    isGenericCoinFrameworkFamily: (family: string) => family === "multiversx",
  };
});

const KEY = "config_multiversx_generic_bridge";
const account = genAccount("multiversx-gate", { currency: getCryptoCurrencyById("elrond") });

async function isGenericBridge() {
  const bridge = await getAccountBridgeByFamily("multiversx");
  const transaction = bridge.createTransaction(account);
  const isLegacyTransaction = "gasLimit" in transaction;

  return !isLegacyTransaction;
}

function setKey(value: boolean | undefined) {
  LiveConfig.setOverride(KEY, value);
  clearBridgeCache("multiversx");
}

describe("generic coin-framework routing gate (MultiversX)", () => {
  beforeAll(() => {
    LiveConfig.setConfig(multiversxConfig);
    resetCoinModulesForTests();
    registerCoinModules(coinModuleLoaders.filter(l => l.family === "multiversx"));
  });

  afterAll(() => {
    LiveConfig.setOverride(KEY, undefined);
    resetCoinModulesForTests();
    clearBridgeCache();
  });

  test("ships defaulting to the legacy bridge, with no override set", async () => {
    setKey(undefined);

    expect(multiversxConfig[KEY].default).toBe(false);
    await expect(isGenericBridge()).resolves.toBe(false);
  });

  test("routes MultiversX through the generic bridge once the key is on", async () => {
    setKey(true);

    await expect(isGenericBridge()).resolves.toBe(true);
  });

  test("returns to the legacy bridge when the key is turned back off", async () => {
    setKey(true);
    await getAccountBridgeByFamily("multiversx");

    setKey(false);

    await expect(isGenericBridge()).resolves.toBe(false);
  });
});
