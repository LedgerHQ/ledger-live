import type { CoinModuleLoader } from "./types";

jest.mock("./registry", () => ({ registerCoinModules: jest.fn() }));
jest.mock("../families/cardano/setup", () => ({ createSetup: jest.fn() }));

const register = async (getCardanoKeychainObservableRange?: () => number) => {
  const { registerAllCoins } = await import("./load-all-coins");
  const { registerCoinModules } = await import("./registry");
  const { coinModuleLoaders } = await import("./loaders");
  const { createSetup } = await import("../families/cardano/setup");

  registerAllCoins({ getCardanoKeychainObservableRange });

  const loaders = jest.mocked(registerCoinModules).mock.calls[0][0];
  const registered = new Map<string, CoinModuleLoader>(
    loaders.map(loader => [loader.family, loader]),
  );
  return { registerCoinModules, coinModuleLoaders, createSetup, loaders, registered };
};

describe("registerAllCoins", () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("registers one loader per family and its coins in one call", async () => {
    const { registerCoinModules, coinModuleLoaders, loaders } = await register();

    expect(registerCoinModules).toHaveBeenCalledTimes(1);
    expect(loaders.map(l => [l.family, l.supportedCoins])).toEqual(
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
