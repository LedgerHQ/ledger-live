import type { CoinModuleLoader } from "./types";

jest.mock("./registry", () => ({ registerCoinModules: jest.fn() }));
jest.mock("../families/cardano/setup", () => ({ createSetup: jest.fn() }));

const register = async (getCardanoKeychainObservableRange?: () => number) => {
  const { registerAllCoins } = await import("./load-all-coins");
  const { registerCoinModules } = await import("./registry");
  const { coinModuleLoaders } = await import("./loaders");
  const { createSetup } = await import("../families/cardano/setup");

  registerAllCoins({ getCardanoKeychainObservableRange });

  const registered = new Map<string, CoinModuleLoader>(
    jest.mocked(registerCoinModules).mock.calls[0][0].map(loader => [loader.family, loader]),
  );
  return { registerCoinModules, coinModuleLoaders, createSetup, registered };
};

describe("registerAllCoins", () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("registers every family and its coins in one call", async () => {
    const { registerCoinModules, coinModuleLoaders, registered } = await register();

    expect(registerCoinModules).toHaveBeenCalledTimes(1);
    expect([...registered.values()].map(l => [l.family, l.supportedCoins])).toEqual(
      coinModuleLoaders.map(l => [l.family, l.supportedCoins]),
    );
  });

  it("keeps the loader of every other family untouched", async () => {
    const { coinModuleLoaders, registered } = await register(() => 30);

    for (const loader of coinModuleLoaders.filter(l => l.family !== "cardano")) {
      expect(registered.get(loader.family)).toBe(loader);
    }
  });

  it("hands the application gap limit to the Cardano setup", async () => {
    const getRange = () => 30;
    const { createSetup, registered } = await register(getRange);

    await registered.get("cardano")?.loadSetup?.();

    expect(createSetup).toHaveBeenCalledWith(getRange);
  });
});
