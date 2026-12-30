import React from "react";
import Config from "react-native-config";
import type { CardanoContext } from "@ledgerhq/coin-cardano/config";
import { loadSetupForFamily } from "@ledgerhq/live-common/coin-modules/registry";
import { cardanoConfig } from "@ledgerhq/live-common/families/cardano/config";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { setEnvUnsafe } from "@shared/env";
import { render, screen } from "@tests/test-renderer";
import DebugEnv from "~/screens/Settings/Debug/Configuration/DebugEnv";

const mockBridgeContexts: CardanoContext[] = [];

jest.mock("@ledgerhq/coin-cardano/bridge", () => ({
  createBridges: (_signerContext: unknown, context: CardanoContext) => {
    mockBridgeContexts.push(context);
    return {};
  },
}));

const bridgeRange = async () => {
  await loadSetupForFamily("cardano");
  const config = await mockBridgeContexts[mockBridgeContexts.length - 1].config("cardano");
  return config.keychainObservableRange;
};

const Stack = createNativeStackNavigator();

const setOnDebugScreen = async (entry: string) => {
  const { user } = render(
    <Stack.Navigator>
      <Stack.Screen name="DebugEnv" component={DebugEnv} />
    </Stack.Navigator>,
  );
  await user.type(screen.getByPlaceholderText("DEBUG_THEME=1"), entry);
  await user.press(screen.getByText("Set value for variable"));
};

describe("Cardano custom gap limit on Mobile (integration)", () => {
  beforeAll(async () => {
    await import("~/live-common-setup");
  });

  beforeEach(() => {
    delete Config.KEYCHAIN_OBSERVABLE_RANGE;
    setEnvUnsafe("KEYCHAIN_OBSERVABLE_RANGE", "0");
    LiveConfig.setConfig(cardanoConfig);
    LiveConfig.setAllOverrides({});
  });

  it("keeps the configured gap limit when the user sets none", async () => {
    await expect(bridgeRange()).resolves.toBe(20);
  });

  it("supplies the build configuration value to the Cardano bridge", async () => {
    Config.KEYCHAIN_OBSERVABLE_RANGE = "30";

    await expect(bridgeRange()).resolves.toBe(30);
  });

  it("supplies the value set on the debug screen to the Cardano bridge", async () => {
    await setOnDebugScreen("KEYCHAIN_OBSERVABLE_RANGE=40");

    await expect(bridgeRange()).resolves.toBe(40);
  });

  it("drops the value reset to 0 on the debug screen", async () => {
    Config.KEYCHAIN_OBSERVABLE_RANGE = "30";

    await setOnDebugScreen("KEYCHAIN_OBSERVABLE_RANGE=0");

    await expect(bridgeRange()).resolves.toBe(20);
  });

  it("prefers the application value to a developer coin configuration override", async () => {
    Config.KEYCHAIN_OBSERVABLE_RANGE = "50";
    LiveConfig.setOverride("config_currency_cardano", { keychainObservableRange: 40 });

    await expect(bridgeRange()).resolves.toBe(50);
  });
});
