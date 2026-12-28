import type { CardanoContext } from "@ledgerhq/coin-cardano/config";
import { loadSetupForFamily } from "@ledgerhq/live-common/coin-modules/registry";
import { cardanoConfig } from "@ledgerhq/live-common/families/cardano/config";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";

const mockBridgeContexts: CardanoContext[] = [];

jest.mock("@ledgerhq/coin-cardano/bridge", () => ({
  createBridges: (_signerContext: unknown, context: CardanoContext) => {
    mockBridgeContexts.push(context);
    return {};
  },
}));

const saveSetting = (value: number) =>
  window.localStorage.setItem(
    "experimentalFlags",
    JSON.stringify({ KEYCHAIN_OBSERVABLE_RANGE: value }),
  );

const bridgeRange = async () => {
  await loadSetupForFamily("cardano");
  const config = await mockBridgeContexts[mockBridgeContexts.length - 1].config("cardano");
  return config.keychainObservableRange;
};

describe("Cardano custom gap limit on Desktop (integration)", () => {
  const initialLaunchValue = process.env.KEYCHAIN_OBSERVABLE_RANGE;

  beforeAll(async () => {
    await import("~/renderer/live-common-setup");
  });

  beforeEach(() => {
    window.localStorage.clear();
    delete process.env.KEYCHAIN_OBSERVABLE_RANGE;
    LiveConfig.setConfig(cardanoConfig);
    LiveConfig.setAllOverrides({});
  });

  afterAll(() => {
    if (initialLaunchValue !== undefined) {
      process.env.KEYCHAIN_OBSERVABLE_RANGE = initialLaunchValue;
    }
  });

  it("keeps the configured gap limit when the user sets none", async () => {
    await expect(bridgeRange()).resolves.toBe(20);
  });

  it("supplies the saved setting to the Cardano bridge", async () => {
    saveSetting(30);

    await expect(bridgeRange()).resolves.toBe(30);
  });

  it("prefers the launch value to a developer coin configuration override", async () => {
    saveSetting(30);
    process.env.KEYCHAIN_OBSERVABLE_RANGE = "50";
    LiveConfig.setOverride("config_currency_cardano", { keychainObservableRange: 40 });

    await expect(bridgeRange()).resolves.toBe(50);
  });
});
