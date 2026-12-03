import React from "react";
import Config from "react-native-config";
import {
  getTestProviderInfo,
  removeTestProviderInfo,
} from "@ledgerhq/live-common/exchange/providers/index";
import {
  RemoteLiveAppProvider,
  useRemoteLiveAppContext,
} from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { track, trackPage } from "@shared/analytics";
import { getEnv, setEnv } from "@shared/env";
import { Text } from "react-native";
import { act, fireEvent, render, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
import { server, http, HttpResponse } from "@tests/server";
import SettingsNavigator from "~/components/RootNavigator/SettingsNavigator";

jest.mock("@react-native-firebase/app", () => ({
  getApp: () => ({ options: { projectId: "ledger-live-staging" } }),
}));

const PROVIDER_INFO = JSON.stringify({
  name: "Test provider",
  publicKey: { curve: "secp256k1", data: "00ff" },
  service: { appVersion: 1, name: "swap" },
  signature: "00ff",
});

const PRODUCTION_CATALOG_URL = "https://live-app-catalog.ledger.com/api/v1/apps";
const CUSTOM_CATALOG_URL = "https://catalog.test/apps";
const EMPTY_CATALOG_URL = "https://empty-catalog.test/apps";

const MANIFEST = {
  id: "test-app",
  name: "Test app",
  url: "https://test-app.test",
  apiVersion: "^2.0.0",
  manifestVersion: "2",
  platforms: ["ios", "android"],
};

const mutableConfig: Record<string, unknown> = Config;

// The jest mock of react-native-screens also renders the native header that the app hides
// behind the Lumen one, so the first match is the nav bar on screen.
const getNavBarTitle = () => screen.getAllByTestId("navigation-header-title")[0];

function CurrentCatalogProvider() {
  return <Text testID="current-catalog-provider">{useRemoteLiveAppContext().provider}</Text>;
}

async function openDeveloper() {
  const rendered = render(
    <RemoteLiveAppProvider
      parameters={{
        allowExperimentalApps: false,
        allowDebugApps: false,
        platform: "ios",
        llVersion: "2.0.0",
        lang: "en",
      }}
      updateFrequency={999999}
    >
      <SettingsNavigator />
      <CurrentCatalogProvider />
    </RemoteLiveAppProvider>,
    { overrideInitialState: withFlagOverrides({ newSettings: { enabled: true } }) },
  );

  await rendered.user.press(await screen.findByTestId("settings-home-developer"));
  expect(await screen.findByTestId("settings-developer")).toBeVisible();

  return rendered;
}

// The Lumen switch changes value rather than being pressed.
const turn = async (testID: string, value: boolean) => {
  const toggle = await screen.findByTestId(testID);

  await act(async () => {
    fireEvent(toggle, "checkedChange", value);
  });
};

const customCatalog = jest.fn(() => HttpResponse.json([MANIFEST]));
const emptyCatalog = jest.fn(() => HttpResponse.json([]));

beforeEach(() => {
  jest.mocked(track).mockClear();
  jest.mocked(trackPage).mockClear();
  customCatalog.mockClear();
  emptyCatalog.mockClear();
  server.use(
    http.get(PRODUCTION_CATALOG_URL, () => HttpResponse.json([])),
    http.get(CUSTOM_CATALOG_URL, customCatalog),
    http.get(EMPTY_CATALOG_URL, emptyCatalog),
  );
});

afterEach(() => {
  setEnv("MANAGER_DEV_MODE", false);
  setEnv("PLATFORM_DEBUG", false);
  setEnv("PLATFORM_EXPERIMENTAL_APPS", false);
  setEnv("MOCK_APP_UPDATE", false);
  setEnv("MOCK_EXCHANGE_TEST_CONFIG", false);
  setEnv("MOCK_EXCHANGE_TEST_PARTNER", false);
  removeTestProviderInfo();
  delete mutableConfig.MANAGER_DEV_MODE;
});

describe("Settings Developer section", () => {
  it("opens from the Settings home, titled Developer", async () => {
    await openDeveloper();

    expect(getNavBarTitle()).toHaveTextContent("Developer");
  });

  it("lists the toggle rows, off by default, without the platform dev tools", async () => {
    await openDeveloper();

    [
      "settings-developer-developer-mode-toggle",
      "settings-developer-allow-debug-apps-toggle",
      "settings-developer-allow-experimental-apps-toggle",
      "settings-developer-mock-app-update-toggle",
      "settings-developer-exchange-dev-mode-toggle",
      "settings-developer-exchange-test-partner-mode-toggle",
    ].forEach(testID => expect(screen.getByTestId(testID)).not.toBeChecked());
    expect(screen.queryByText("Enable platform dev tools")).toBeNull();
  });

  it.each([
    ["settings-developer-developer-mode-toggle", "MANAGER_DEV_MODE"],
    ["settings-developer-allow-debug-apps-toggle", "PLATFORM_DEBUG"],
    ["settings-developer-allow-experimental-apps-toggle", "PLATFORM_EXPERIMENTAL_APPS"],
    ["settings-developer-mock-app-update-toggle", "MOCK_APP_UPDATE"],
    ["settings-developer-exchange-dev-mode-toggle", "MOCK_EXCHANGE_TEST_CONFIG"],
    ["settings-developer-exchange-test-partner-mode-toggle", "MOCK_EXCHANGE_TEST_PARTNER"],
  ] as const)("stores the %s switch in %s", async (testID, env) => {
    await openDeveloper();

    await turn(testID, true);

    expect(getEnv(env)).toBe(true);
    expect(screen.getByTestId(testID)).toBeChecked();
  });

  it("shows a value changed elsewhere in the app", async () => {
    setEnv("MOCK_APP_UPDATE", true);

    await openDeveloper();

    expect(screen.getByTestId("settings-developer-mock-app-update-toggle")).toBeChecked();
  });

  it("disables Developer mode when the build forces it", async () => {
    mutableConfig.MANAGER_DEV_MODE = "1";

    await openDeveloper();

    expect(screen.getByTestId("settings-developer-developer-mode-toggle")).toBeDisabled();
  });

  it("opens the local apps screen from Add a local app, whose description mentions the manifest", async () => {
    const { user } = await openDeveloper();

    expect(
      screen.getByText("Browse local files and add a local app using a local manifest"),
    ).toBeVisible();
    await user.press(screen.getByTestId("settings-developer-add-local-app"));

    expect(await screen.findByPlaceholderText("Paste your manifest json")).toBeVisible();
  });

  it("opens the custom CAL reference screen from its row", async () => {
    const { user } = await openDeveloper();

    await user.press(screen.getByTestId("settings-developer-cal-reference"));

    expect(await screen.findByTestId("custom-cal-ref-switch")).toBeVisible();
  });

  it("registers the provider info typed once Exchange dev mode is on", async () => {
    const { user } = await openDeveloper();
    expect(screen.queryByTestId("settings-developer-exchange-provider-info-input")).toBeNull();

    await turn("settings-developer-exchange-dev-mode-toggle", true);
    await user.paste(
      screen.getByTestId("settings-developer-exchange-provider-info-input"),
      PROVIDER_INFO,
    );
    await user.press(screen.getByTestId("settings-developer-exchange-provider-info-submit"));

    expect(getTestProviderInfo()?.name).toBe("Test provider");
  });

  it("applies a catalog provider that serves apps", async () => {
    const { user } = await openDeveloper();

    await user.press(screen.getByTestId("settings-developer-catalog-provider-segment-custom"));
    await user.paste(
      screen.getByTestId("settings-developer-catalog-provider-input"),
      CUSTOM_CATALOG_URL,
    );
    expect(await screen.findByText("This catalog serves apps")).toBeVisible();
    await user.press(screen.getByTestId("settings-developer-catalog-provider-submit"));

    await waitFor(() =>
      expect(screen.getByTestId("current-catalog-provider")).toHaveTextContent(CUSTOM_CATALOG_URL),
    );
  });

  it("says no apps were found, and keeps Apply disabled, for a catalog without apps", async () => {
    const { user } = await openDeveloper();

    await user.press(screen.getByTestId("settings-developer-catalog-provider-segment-custom"));
    await user.paste(
      screen.getByTestId("settings-developer-catalog-provider-input"),
      EMPTY_CATALOG_URL,
    );

    expect(await screen.findByText("No apps found at this URL")).toBeVisible();
    expect(emptyCatalog).toHaveBeenCalled();
    expect(screen.getByTestId("settings-developer-catalog-provider-submit")).toBeDisabled();
  });

  it("sends no event and no Developer page view", async () => {
    await openDeveloper();
    await turn("settings-developer-allow-debug-apps-toggle", true);

    expect(track).not.toHaveBeenCalled();
    expect(trackPage).not.toHaveBeenCalledWith(
      expect.objectContaining({ name: "Developer" }),
      expect.anything(),
    );
  });
});
