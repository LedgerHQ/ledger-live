import React from "react";
import { Alert, Text } from "react-native";
import { userIdSelector } from "@domain/entity-client-identity";
import { trackPage } from "@shared/analytics";
import { copyToClipboard } from "@shared/clipboard";
import { syncRemoteConfig } from "@shared/feature-flags";
import { getEnv, setEnv } from "@shared/env";
import { genAccount } from "@ledgerhq/live-common/mock/account";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
  withFlagOverrides,
} from "@tests/test-renderer";
import type { DebugSectionId } from "@features/flow-settings-debug";
import { replaceAccounts } from "~/actions/accounts";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { addKnownBleDevice } from "~/actions/ble";
import { addKnownDevice, mapBleDeviceToKnownDevice } from "~/reducers/knownDevices";
import SettingsNavigator from "~/components/RootNavigator/SettingsNavigator";
import { StickyHeader } from "LLM/features/LandingPages/screens/LargeMoverLandingPage/components/StickyHeader";
import { hasCompletedOnboardingSelector, readOnlyModeEnabledSelector } from "~/reducers/settings";

jest.mock("@react-native-firebase/app", () => ({
  getApp: () => ({ options: { projectId: "ledger-live-staging" } }),
}));
jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));
jest.mock("LLM/features/DevTools/screens/DevToolsScreen", () => ({
  __esModule: true,
  default: MockDevToolsScreen,
}));

jest.mock("LLM/features/LandingPages/screens/LargeMoverLandingPage", () => ({
  __esModule: true,
  LargeMoverLandingPage: MockLargeMoverLandingPage,
}));

function MockLargeMoverLandingPage({
  route,
  preferDismiss,
}: {
  route: { params?: { ledgerIds?: string; initialRange?: string } };
  preferDismiss?: boolean;
}) {
  return (
    <>
      <StickyHeader preferDismiss={preferDismiss} />
      <Text testID="large-mover-landing-page">
        {`${route.params?.initialRange}:${route.params?.ledgerIds}`}
      </Text>
    </>
  );
}

function MockDevToolsScreen({ route }: { route: { params?: { toolId?: string } } }) {
  return <Text testID="devtools-screen">{route.params?.toolId}</Text>;
}

const mockCopyToClipboard = jest.mocked(copyToClipboard);

const currentEnv = (env: string) => screen.getByText(new RegExp(`current env is "${env}"`));

const RECOVER_SIMU_FLAG = { enabled: true, params: { protectId: "protect-simu" } };

async function openDebug(
  flagOverrides: Parameters<typeof withFlagOverrides>[0] = {},
  { simulateApolloDevice = false }: Readonly<{ simulateApolloDevice?: boolean }> = {},
) {
  const applyFlags = withFlagOverrides({ newSettings: { enabled: true }, ...flagOverrides });
  const rendered = render(<SettingsNavigator />, {
    overrideInitialState: state => {
      const withFlags = applyFlags(state);
      return simulateApolloDevice
        ? { ...withFlags, settings: { ...withFlags.settings, simulateApolloDevice: true } }
        : withFlags;
    },
  });

  await rendered.user.press(await screen.findByTestId("settings-home-debug"));
  expect(await screen.findByTestId("settings-debug")).toBeVisible();

  return rendered;
}

async function openDebugSection(
  section: DebugSectionId,
  flagOverrides: Parameters<typeof withFlagOverrides>[0] = {},
  options?: Readonly<{ simulateApolloDevice?: boolean }>,
) {
  const rendered = await openDebug(flagOverrides, options);

  await rendered.user.press(screen.getByTestId(`settings-debug-section-${section}`));
  expect(await screen.findByTestId(`settings-debug-${section}`)).toBeVisible();

  return rendered;
}

// The Lumen switch changes value rather than being pressed.
const turn = async (testID: string, value: boolean) => {
  const toggle = await screen.findByTestId(testID);

  await act(async () => {
    fireEvent(toggle, "checkedChange", value);
  });
};

beforeEach(() => {
  mockCopyToClipboard.mockReset();
  mockCopyToClipboard.mockResolvedValue(true);
});

afterEach(() => {
  setEnv("ANALYTICS_CONSOLE", false);
  setEnv("DEBUG_THEME", false);
  setEnv("JS_THREAD_MONITOR", false);
  setEnv("FORCE_PROVIDER", 1);
  setEnv("EIP1559_MINIMUM_FEES_GATE", true);
  setEnv("EIP1559_PRIORITY_FEE_LOWER_GATE", 0.85);
  setEnv("EIP1559_BASE_FEE_MULTIPLIER", 1.6);
  setEnv("ENABLE_NETWORK_LOGS", false);
});

describe("Settings Debug section", () => {
  it.each(["cancel", "destructive"] as const)(
    "forgets devices only on confirmation (%s)",
    async choice => {
      const { user, store } = await openDebugSection("debugging");
      const device = { id: "ble-id", name: "Nano X", modelId: DeviceModelId.nanoX };
      const knownDevice = mapBleDeviceToKnownDevice(device);
      act(() => {
        store.dispatch(addKnownBleDevice(device));
        store.dispatch(addKnownDevice(knownDevice));
      });

      const alert = jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
        const button = buttons?.find(item => item.style === choice);
        if (!button) throw new Error("Missing confirmation button");
        button.onPress?.();
      });
      try {
        await user.press(screen.getByTestId("settings-debug-forget-devices"));
        expect(alert).toHaveBeenCalledTimes(1);
        expect(store.getState().ble.knownDevices).toEqual(choice === "cancel" ? [device] : []);
        expect(store.getState().knownDevices.knownDevices).toEqual(
          choice === "cancel" ? [knownDevice] : [],
        );
      } finally {
        alert.mockRestore();
      }
    },
  );

  it("lists the eight sections in the hub", async () => {
    await openDebug();

    [
      "Devtools",
      "Features and flows",
      "Configuration",
      "Connectivity",
      "Debugging",
      "Information",
      "Performance",
      "Mock accounts",
    ].forEach(title => expect(screen.getByText(title)).toBeVisible());
  });

  it("opens the custom lock-screen tester and graphical assets together", async () => {
    const { user } = await openDebugSection("featuresAndFlows");
    await user.press(screen.getByTestId("settings-debug-entry-customLockScreen"));

    expect(await screen.findByText("Ledger Stax")).toBeVisible();
    expect(screen.getByText("Test lock screen")).toBeVisible();
    expect(screen.getByText("Show all assets")).toBeVisible();
  });

  it("finds a tool from the search and keeps it usable", async () => {
    const { user } = await openDebug();

    await user.type(screen.getByTestId("settings-debug-search"), "theme toggle");
    await turn("settings-debug-theme-toggle-toggle", true);

    expect(getEnv("DEBUG_THEME")).toBe(true);
  });

  it("excludes results matching only a category title", async () => {
    const { user } = await openDebug();

    await user.type(screen.getByTestId("settings-debug-search"), "fe");

    expect(screen.getByTestId("settings-debug-entry-featureFlags")).toBeVisible();
    expect(screen.queryByTestId("settings-debug-section-featuresAndFlows")).toBeNull();
    expect(screen.queryByTestId("settings-debug-entry-snackbars")).toBeNull();
  });

  it("lists the entries of a section when it is pressed", async () => {
    await openDebugSection("connectivity");

    expect(screen.getByText("Mock server")).toBeVisible();
    expect(screen.getByText("HTTP transport")).toBeVisible();
  });

  it("goes back from a section to the hub, not to the Settings home", async () => {
    const { user } = await openDebugSection("connectivity");

    await user.press(screen.getByLabelText("Back"));

    expect(await screen.findByTestId("settings-debug")).toBeVisible();
  });

  it("tags the tools that erase data", async () => {
    await openDebugSection("generators");

    expect(
      within(screen.getByTestId("settings-debug-entry-mockAccounts")).getByText("Erases data"),
    ).toBeVisible();
  });

  it("opens Mock accounts from Generators and returns on Back", async () => {
    const { user } = await openDebugSection("generators");

    await user.press(screen.getByTestId("settings-debug-entry-mockAccounts"));

    expect(await screen.findByTestId("settings-debug-mock-accounts-preset-empty")).toBeVisible();

    await user.press(screen.getByLabelText("Back"));

    expect(await screen.findByTestId("settings-debug-generators")).toBeVisible();
  });

  it("removes every account from Mock accounts once confirmed", async () => {
    const { user, store } = await openDebugSection("generators");
    act(() => {
      store.dispatch(replaceAccounts([genAccount("remove-all")]));
    });

    await user.press(
      within(screen.getByTestId("settings-debug-remove-all-accounts")).getByText("Remove"),
    );
    await user.press(
      await screen.findByTestId("settings-debug-remove-all-accounts-confirm-remove"),
    );

    await waitFor(() => expect(store.getState().accounts.active).toEqual([]));
  });

  it("shows the running JS engine directly in the Information section", async () => {
    await openDebugSection("information");

    const row = within(screen.getByTestId("settings-debug-js-engine"));
    expect(row.getByText("JS Engine")).toBeVisible();
    expect(row.getByText(global.HermesInternal ? "Hermes" : "Jsc")).toBeVisible();
  });

  it("lists the playgrounds and QA tools of Features and flows, without the desktop ones", async () => {
    await openDebugSection("featuresAndFlows");

    [
      "Product and release tours",
      "Post-onboarding",
      "Info state playground",
      "Device action content playground",
      "Device simulation",
      "Braze content cards",
    ].forEach(title => expect(screen.getByText(title)).toBeVisible());
    expect(screen.queryByText("Generic awareness modal")).toBeNull();
  });

  it("leaves Device simulation out of Configuration", async () => {
    await openDebugSection("configuration");

    expect(screen.queryByText("Device simulation")).toBeNull();
  });

  it("shows the user id in the Information section", async () => {
    const { store } = await openDebugSection("information");
    const userId = userIdSelector(store.getState()).exportUserIdForAnalytics();

    expect(screen.getByText("User ID")).toBeVisible();
    expect(screen.getByText(userId)).toBeVisible();
  });

  it("copies the user id when the row is pressed", async () => {
    const { user, store } = await openDebugSection("information");
    const userId = userIdSelector(store.getState()).exportUserIdForAnalytics();

    await user.press(screen.getByTestId("settings-debug-user-id"));

    expect(mockCopyToClipboard).toHaveBeenCalledWith(userId);
  });

  it("shows the analytics console and theme toggle rows in Configuration, off by default", async () => {
    await openDebugSection("configuration");

    expect(screen.getByText("Allow analytics console")).toBeVisible();
    expect(screen.getByText("Display and allow opening analytics console.")).toBeVisible();
    expect(screen.getByText("Theme toggle")).toBeVisible();
    expect(screen.getByText("Display a floating overlay to quickly switch themes.")).toBeVisible();
    expect(getEnv("ANALYTICS_CONSOLE")).toBe(false);
    expect(getEnv("DEBUG_THEME")).toBe(false);
  });

  it("shows the onboarding state rows in Configuration, reset tagged as erasing data", async () => {
    await openDebugSection("configuration");

    const reset = within(screen.getByTestId("settings-debug-reset-onboarding-state"));
    expect(reset.getByText("Reset onboarding state")).toBeVisible();
    expect(reset.getByText("Erases data")).toBeVisible();
    expect(screen.getByText("Skip onboarding")).toBeVisible();
  });

  it("skips the onboarding from Configuration", async () => {
    const { user, store } = await openDebugSection("configuration");

    await user.press(screen.getByTestId("settings-debug-skip-onboarding"));

    expect(hasCompletedOnboardingSelector(store.getState())).toBe(true);
    expect(readOnlyModeEnabledSelector(store.getState())).toBe(false);
  });

  it("resets the onboarding state from Configuration", async () => {
    const { user, store } = await openDebugSection("configuration");

    await user.press(screen.getByTestId("settings-debug-skip-onboarding"));
    await user.press(screen.getByTestId("settings-debug-reset-onboarding-state"));

    expect(hasCompletedOnboardingSelector(store.getState())).toBe(false);
    expect(readOnlyModeEnabledSelector(store.getState())).toBe(true);
  });

  it.each([
    ["featureFlags", "feature-flags"],
    ["appToggles", "app-toggles"],
  ])("opens DevTools on %s from Configuration", async (entry, tool) => {
    const { user } = await openDebugSection("configuration");

    await user.press(screen.getByTestId(`settings-debug-entry-${entry}`));

    expect(await screen.findByTestId("devtools-screen")).toHaveTextContent(tool);
  });

  it("turns the analytics console on, and stores it in ANALYTICS_CONSOLE", async () => {
    await openDebugSection("configuration");

    await turn("settings-debug-analytics-console-toggle", true);

    expect(getEnv("ANALYTICS_CONSOLE")).toBe(true);
  });

  it("turns the theme toggle on, and stores it in DEBUG_THEME", async () => {
    await openDebugSection("configuration");

    await turn("settings-debug-theme-toggle-toggle", true);

    expect(getEnv("DEBUG_THEME")).toBe(true);
  });

  it("shows the rows moved from Experimental in Configuration, without extended account search", async () => {
    await openDebugSection("configuration");

    [
      "My Ledger provider",
      "Deactivate EIP1559 minimum priority fee gate",
      "Custom priority fee gate",
      "Enable network logs",
    ].forEach(title => expect(screen.getByText(title)).toBeVisible());
    expect(screen.queryByText("Extended account search")).toBeNull();
  });

  it.each([
    ["settings-debug-eip1559-minimum-fees-gate-toggle", "EIP1559_MINIMUM_FEES_GATE", false],
    ["settings-debug-network-logs-toggle", "ENABLE_NETWORK_LOGS", true],
  ] as const)("writes %s to %s", async (toggleTestId, envName, expected) => {
    await openDebugSection("configuration");

    await turn(toggleTestId, true);

    expect(getEnv(envName)).toBe(expected);
  });

  it("steps the My Ledger provider up and stores it in FORCE_PROVIDER", async () => {
    const { user } = await openDebugSection("configuration");

    await user.press(screen.getByTestId("settings-debug-force-provider-increment"));

    expect(getEnv("FORCE_PROVIDER")).toBe(2);
  });

  it.each([
    [
      "hideMyLedgerProvider flag param",
      { newSettings: { enabled: true, params: { hideMyLedgerProvider: true } } },
      false,
    ],
    ["Apollo simulation", {}, true],
  ] as const)(
    "hides My Ledger provider in Configuration and search via %s",
    async (_label, flags, simulateApolloDevice) => {
      const { user } = await openDebug(flags, { simulateApolloDevice });

      await user.type(screen.getByTestId("settings-debug-search"), "provider");
      expect(screen.queryByText("My Ledger provider")).toBeNull();
      expect(screen.getByTestId("settings-debug-search-empty")).toBeVisible();

      await user.clear(screen.getByTestId("settings-debug-search"));
      await user.press(screen.getByTestId("settings-debug-section-configuration"));
      expect(await screen.findByTestId("settings-debug-configuration")).toBeVisible();
      expect(screen.queryByText("My Ledger provider")).toBeNull();
    },
  );

  it("stores the priority fee gate percentage as a ratio", async () => {
    const { user } = await openDebugSection("configuration");

    await user.press(
      screen.getByTestId("settings-debug-eip1559-priority-fee-lower-gate-decrement"),
    );

    expect(getEnv("EIP1559_PRIORITY_FEE_LOWER_GATE")).toBe(0.84);
  });

  it("steps the base fee multiplier up by 0.1", async () => {
    const { user } = await openDebugSection("configuration");

    await user.press(screen.getByTestId("settings-debug-eip1559-base-fee-multiplier-increment"));

    expect(getEnv("EIP1559_BASE_FEE_MULTIPLIER")).toBe(1.7);
  });

  it("lists Install set of apps in Features and flows", async () => {
    await openDebugSection("featuresAndFlows");

    expect(screen.getByText("Install set of apps")).toBeVisible();
  });

  it("opens the Large Mover landing page with the debug currencies, and closes it back to the menu", async () => {
    const { user } = await openDebugSection("featuresAndFlows");

    await user.press(screen.getByText("Large Mover"));

    const page = await screen.findByTestId("large-mover-landing-page");
    expect(page).toHaveTextContent(/^day:bitcoin,ethereum,solana/);

    await user.press(screen.getByTestId("NavigationHeaderCloseButton"));
    expect(await screen.findByTestId("settings-debug-featuresAndFlows")).toBeVisible();
  });

  it("shows the JS thread monitor in Performance, off by default", async () => {
    await openDebugSection("performance");

    expect(screen.getByText("JS thread monitor")).toBeVisible();
    expect(getEnv("JS_THREAD_MONITOR")).toBe(false);
  });

  it("turns the JS thread monitor on, and stores it in JS_THREAD_MONITOR", async () => {
    await openDebugSection("performance");

    await turn("settings-debug-js-thread-monitor-toggle", true);

    expect(getEnv("JS_THREAD_MONITOR")).toBe(true);
  });

  it("tracks the Settings home but no Debug page", async () => {
    jest.mocked(trackPage).mockClear();

    await openDebug();

    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({ category: "Settings" }),
      expect.anything(),
    );
    expect(trackPage).not.toHaveBeenCalledWith(
      expect.objectContaining({ category: "Settings", name: "Debug" }),
      expect.anything(),
    );
  });

  describe("Ledger Recover deeplinks environment", () => {
    const recoverToggle = "settings-debug-recover-deeplinks-toggle";
    it("shows the row in Configuration with the environment of the Recover flag", async () => {
      await openDebugSection("configuration", { protectServicesMobile: RECOVER_SIMU_FLAG });

      expect(screen.getByText("Ledger Recover deeplinks environment")).toBeVisible();
      expect(currentEnv("protect-simu")).toBeVisible();
      expect(screen.getByTestId(recoverToggle)).not.toBeChecked();
    });

    it("moves the Recover flag to the production deeplinks, and back to the flag of the build", async () => {
      await openDebugSection("configuration", { protectServicesMobile: RECOVER_SIMU_FLAG });

      await turn(recoverToggle, true);
      expect(currentEnv("protect-prod")).toBeVisible();

      await turn(recoverToggle, false);
      expect(currentEnv("protect-simu")).toBeVisible();
    });

    it("switches off production deeplinks when production comes from remote config", async () => {
      const { store } = await openDebugSection("configuration");
      const action = syncRemoteConfig();
      const remoteFeature = { enabled: true, params: { protectId: "protect-prod" } };
      act(() => {
        store.dispatch({
          ...action,
          meta: { ...action.meta, remoteFlags: { protectServicesMobile: remoteFeature } },
        });
      });
      expect(screen.getByTestId(recoverToggle)).toBeChecked();

      await turn(recoverToggle, false);

      expect(screen.getByTestId(recoverToggle)).not.toBeChecked();
      expect(currentEnv("protect-simu")).toBeVisible();
      expect(store.getState().featureFlags.overrides.protectServicesMobile).toEqual({
        enabled: true,
        params: { protectId: "protect-simu" },
      });
    });

    it("finds the row from the search and keeps it usable", async () => {
      const { user } = await openDebug({ protectServicesMobile: RECOVER_SIMU_FLAG });

      await user.type(screen.getByTestId("settings-debug-search"), "recover deeplinks");
      await turn(recoverToggle, true);

      expect(currentEnv("protect-prod")).toBeVisible();
    });
  });
});
