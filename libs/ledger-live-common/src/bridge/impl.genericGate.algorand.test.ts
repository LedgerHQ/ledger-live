import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { algorandConfig } from "../families/algorand/config";
import { coinModuleLoaders } from "../coin-modules/loaders";
import { registerCoinModules, resetCoinModulesForTests } from "../coin-modules/registry";
import { clearBridgeCache, getAccountBridgeByFamily } from ".";

// The shipped family list does not hold Algorand yet, so this file lists it.
jest.mock("./generic-coin-framework/genericCoinFrameworkFamilies", () => {
  return {
    ...jest.requireActual("./generic-coin-framework/genericCoinFrameworkFamilies"),
    isGenericCoinFrameworkFamily: (family: string) => family === "algorand",
  };
});

const KEY = "config_algorand_generic_bridge";

// Only the generic account bridge carries the token sub-account raw hooks.
const isGenericBridge = async () => {
  const bridge = await getAccountBridgeByFamily("algorand");
  return "assignFromTokenAccountRaw" in bridge;
};

const setKey = (value: boolean | undefined) => {
  LiveConfig.setOverride(KEY, value);
  clearBridgeCache("algorand");
};

describe("generic coin-framework routing gate (Algorand)", () => {
  beforeAll(() => {
    LiveConfig.setConfig(algorandConfig);
    resetCoinModulesForTests();
    registerCoinModules(coinModuleLoaders.filter(l => l.family === "algorand"));
  });

  afterAll(() => {
    LiveConfig.setOverride(KEY, undefined);
    resetCoinModulesForTests();
    clearBridgeCache();
  });

  test("ships defaulting to the legacy bridge, with no override set", async () => {
    setKey(undefined);

    expect(algorandConfig[KEY].default).toBe(false);
    await expect(isGenericBridge()).resolves.toBe(false);
  });

  test("routes Algorand through the generic bridge once the key is on", async () => {
    setKey(true);

    await expect(isGenericBridge()).resolves.toBe(true);
  });

  test("returns to the legacy bridge when the key is turned back off", async () => {
    setKey(true);
    await getAccountBridgeByFamily("algorand");

    setKey(false);

    await expect(isGenericBridge()).resolves.toBe(false);
  });
});
