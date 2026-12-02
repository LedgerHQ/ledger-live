import React from "react";
import { Route, Routes, useLocation } from "react-router";
import {
  getTestProviderInfo,
  removeTestProviderInfo,
} from "@ledgerhq/live-common/exchange/providers/index";
import {
  RemoteLiveAppProvider,
  useRemoteLiveAppContext,
} from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { track, trackPage } from "@shared/analytics";
import { getEnv, setEnv } from "@shared/env";
import { SettingsRoute } from "LLD/features/Settings";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import { server, http, HttpResponse } from "tests/server";
import { render, screen, waitFor, withFlagOverrides } from "tests/testSetup";

const PROVIDER_INFO = JSON.stringify({
  name: "Test provider",
  publicKey: { curve: "secp256k1", data: "00ff" },
  service: { appVersion: 1, name: "swap" },
  signature: "00ff",
});

const PRODUCTION_CATALOG_URL = "https://live-app-catalog.ledger.com/api/v1/apps";
const CUSTOM_CATALOG_URL = "https://catalog.test/apps";
const EMPTY_CATALOG_URL = "https://empty-catalog.test/apps";

const MANIFEST: LiveAppManifest = {
  id: "test-app",
  name: "Test app",
  url: "https://test-app.test",
  homepageUrl: "https://test-app.test",
  apiVersion: "^2.0.0",
  manifestVersion: "2",
  branch: "stable",
  platforms: ["desktop"],
  domains: ["https://"],
  visibility: "searchable",
  categories: ["buy"],
  content: { description: { en: "Test app." }, shortDescription: { en: "Test app." } },
  currencies: ["ethereum"],
  permissions: ["account.list"],
};

type FlagOverrides = Parameters<typeof withFlagOverrides>[0];

type RenderDeveloperOptions = Readonly<{
  isFlagEnabled?: boolean;
  developerMode?: boolean;
  newSettingsParams?: Readonly<{ hideMockAppUpdate?: boolean; hideMyLedgerProvider?: boolean }>;
  initialRoute?: string;
}>;

function CurrentCatalogProvider() {
  return <span data-testid="current-catalog-provider">{useRemoteLiveAppContext().provider}</span>;
}

function CurrentPath() {
  return <span data-testid="current-path">{useLocation().pathname}</span>;
}

function renderDeveloper({
  isFlagEnabled = true,
  developerMode = true,
  newSettingsParams,
  initialRoute = "/settings/developer",
}: RenderDeveloperOptions = {}) {
  const flags: FlagOverrides = {
    newSettings: { enabled: isFlagEnabled, params: newSettingsParams },
  };
  return render(
    <RemoteLiveAppProvider
      parameters={{
        allowExperimentalApps: false,
        allowDebugApps: false,
        platform: "desktop",
        llVersion: "2.0.0",
        lang: "en",
      }}
      updateFrequency={999999}
    >
      <Routes>
        <Route
          path="/settings/*"
          element={
            <>
              <SettingsRoute legacySettings={<span>Legacy settings</span>} />
              <CurrentPath />
              <CurrentCatalogProvider />
            </>
          }
        />
      </Routes>
    </RemoteLiveAppProvider>,
    {
      initialRoute,
      initialState: {
        ...withFlagOverrides(flags),
        settings: {
          ...SETTINGS_INITIAL_STATE,
          developerMode,
          allowDebugApps: false,
          allowExperimentalApps: false,
        },
      },
    },
  );
}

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
  setEnv("MOCK_APP_UPDATE", false);
  setEnv("MOCK_EXCHANGE_TEST_CONFIG", false);
  setEnv("MOCK_EXCHANGE_TEST_PARTNER", false);
  removeTestProviderInfo();
});

describe("Developer section with newSettings on", () => {
  it("shows the toggle rows, off by default", () => {
    renderDeveloper();

    expect(screen.getByTestId("settings-developer")).toBeInTheDocument();
    expect(screen.getByText("Developer mode")).toBeInTheDocument();
    expect(screen.getByText("Allow debug apps")).toBeInTheDocument();
    expect(screen.getByText("Allow experimental apps")).toBeInTheDocument();
    expect(screen.getByText("Mock app update")).toBeInTheDocument();
    expect(screen.getByTestId("settings-developer-developer-mode-toggle")).not.toBeChecked();
    expect(screen.getByTestId("settings-developer-allow-debug-apps-toggle")).not.toBeChecked();
    expect(
      screen.getByTestId("settings-developer-allow-experimental-apps-toggle"),
    ).not.toBeChecked();
    expect(screen.getByTestId("settings-developer-mock-app-update-toggle")).not.toBeChecked();
    expect(screen.getByText("Exchange dev mode")).toBeInTheDocument();
    expect(screen.getByTestId("settings-developer-exchange-dev-mode-toggle")).not.toBeChecked();
    expect(screen.getByText("Enable platform dev tools")).toBeInTheDocument();
    expect(
      screen.getByTestId("settings-developer-enable-platform-dev-tools-toggle"),
    ).not.toBeChecked();
    expect(screen.getByText("Exchange in Test Partner Mode")).toBeInTheDocument();
    expect(
      screen.getByTestId("settings-developer-exchange-test-partner-mode-toggle"),
    ).not.toBeChecked();
  });

  it("sends no page view", () => {
    renderDeveloper();

    expect(trackPage).not.toHaveBeenCalled();
  });

  it("turns Developer mode on in MANAGER_DEV_MODE", async () => {
    const { user } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-developer-mode-toggle"));

    expect(getEnv("MANAGER_DEV_MODE")).toBe(true);
    expect(screen.getByTestId("settings-developer-developer-mode-toggle")).toBeChecked();
    expect(track).not.toHaveBeenCalled();
  });

  it("stores Allow debug apps in the app store", async () => {
    const { user, store } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-allow-debug-apps-toggle"));

    expect(store.getState().settings.allowDebugApps).toBe(true);
    expect(screen.getByTestId("settings-developer-allow-debug-apps-toggle")).toBeChecked();
    expect(track).not.toHaveBeenCalled();
  });

  it("stores Allow experimental apps in the app store", async () => {
    const { user, store } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-allow-experimental-apps-toggle"));

    expect(store.getState().settings.allowExperimentalApps).toBe(true);
    expect(track).not.toHaveBeenCalled();
  });

  it("turns Mock app update on in MOCK_APP_UPDATE", async () => {
    const { user } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-mock-app-update-toggle"));

    expect(getEnv("MOCK_APP_UPDATE")).toBe(true);
    expect(screen.getByTestId("settings-developer-mock-app-update-toggle")).toBeChecked();
    expect(track).not.toHaveBeenCalled();
  });

  it("stores Enable platform dev tools in the app store", async () => {
    const { user, store } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-enable-platform-dev-tools-toggle"));

    expect(store.getState().settings.enablePlatformDevTools).toBe(true);
    expect(screen.getByTestId("settings-developer-enable-platform-dev-tools-toggle")).toBeChecked();
    expect(track).not.toHaveBeenCalled();
  });

  it("turns Exchange in Test Partner Mode on in MOCK_EXCHANGE_TEST_PARTNER", async () => {
    const { user } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-exchange-test-partner-mode-toggle"));

    expect(getEnv("MOCK_EXCHANGE_TEST_PARTNER")).toBe(true);
    expect(
      screen.getByTestId("settings-developer-exchange-test-partner-mode-toggle"),
    ).toBeChecked();
  });

  it("selects the production catalog, without a field, by default", () => {
    renderDeveloper();

    expect(screen.getByText("Set the catalog apps provider")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Production" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.queryByTestId("settings-developer-catalog-provider-input"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("current-catalog-provider")).toHaveTextContent("production");
  });

  it("shows the catalog provider field, with Apply disabled, once Custom is chosen", async () => {
    const { user } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-catalog-provider-segment-custom"));

    expect(screen.getByRole("radio", { name: "Custom" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("settings-developer-catalog-provider-input")).toBeVisible();
    expect(screen.getByTestId("settings-developer-catalog-provider-submit")).toBeDisabled();
  });

  it("applies a catalog provider that serves apps, without tracking it", async () => {
    const { user } = renderDeveloper();
    await user.click(screen.getByTestId("settings-developer-catalog-provider-segment-custom"));

    await user.click(screen.getByTestId("settings-developer-catalog-provider-input"));
    await user.paste(CUSTOM_CATALOG_URL);
    expect(await screen.findByText("This catalog serves apps")).toBeVisible();
    expect(screen.getByTestId("settings-developer-catalog-provider-submit")).toBeEnabled();
    await user.click(screen.getByTestId("settings-developer-catalog-provider-submit"));

    await waitFor(() =>
      expect(screen.getByTestId("current-catalog-provider")).toHaveTextContent(CUSTOM_CATALOG_URL),
    );
    expect(track).not.toHaveBeenCalled();
    expect(screen.getByTestId("settings-developer-catalog-provider-submit")).toBeDisabled();
  });

  it("says no apps were found, and keeps Apply disabled, for a catalog provider without apps", async () => {
    const { user } = renderDeveloper();
    await user.click(screen.getByTestId("settings-developer-catalog-provider-segment-custom"));

    await user.click(screen.getByTestId("settings-developer-catalog-provider-input"));
    await user.paste(EMPTY_CATALOG_URL);

    expect(await screen.findByText("No apps found at this URL")).toBeVisible();
    expect(emptyCatalog).toHaveBeenCalled();
    expect(screen.getByTestId("settings-developer-catalog-provider-submit")).toBeDisabled();
  });

  it("goes back to the production catalog when Production is chosen", async () => {
    const { user } = renderDeveloper();
    await user.click(screen.getByTestId("settings-developer-catalog-provider-segment-custom"));
    await user.click(screen.getByTestId("settings-developer-catalog-provider-input"));
    await user.paste(CUSTOM_CATALOG_URL);
    await waitFor(() =>
      expect(screen.getByTestId("settings-developer-catalog-provider-submit")).toBeEnabled(),
    );
    await user.click(screen.getByTestId("settings-developer-catalog-provider-submit"));

    await user.click(screen.getByTestId("settings-developer-catalog-provider-segment-production"));

    await waitFor(() =>
      expect(screen.getByTestId("current-catalog-provider")).toHaveTextContent("production"),
    );
    expect(
      screen.queryByTestId("settings-developer-catalog-provider-input"),
    ).not.toBeInTheDocument();
  });

  it("shows no provider info field while Exchange dev mode is off", () => {
    renderDeveloper();

    expect(
      screen.queryByTestId("settings-developer-exchange-provider-info-input"),
    ).not.toBeInTheDocument();
  });

  it("turns Exchange dev mode on in MOCK_EXCHANGE_TEST_CONFIG, and shows the provider info field", async () => {
    const { user } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-exchange-dev-mode-toggle"));

    expect(getEnv("MOCK_EXCHANGE_TEST_CONFIG")).toBe(true);
    expect(screen.getByTestId("settings-developer-exchange-provider-info-input")).toBeVisible();
    expect(screen.getByTestId("settings-developer-exchange-provider-info-submit")).toBeDisabled();
  });

  it("registers the provider info typed in the field once Apply is clicked", async () => {
    setEnv("MOCK_EXCHANGE_TEST_CONFIG", true);
    const { user } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-exchange-provider-info-input"));
    await user.paste(PROVIDER_INFO);
    await user.click(screen.getByTestId("settings-developer-exchange-provider-info-submit"));

    expect(getTestProviderInfo()?.name).toBe("Test provider");
    expect(screen.getByTestId("settings-developer-exchange-provider-info-submit")).toBeDisabled();
  });

  it("shows a value changed elsewhere in the app", () => {
    setEnv("MOCK_APP_UPDATE", true);

    renderDeveloper();

    expect(screen.getByTestId("settings-developer-mock-app-update-toggle")).toBeChecked();
  });

  it("hides Mock app update when the flag asks for it", () => {
    renderDeveloper({ newSettingsParams: { hideMockAppUpdate: true } });

    expect(screen.queryByText("Mock app update")).not.toBeInTheDocument();
    expect(screen.getByText("Allow debug apps")).toBeInTheDocument();
  });

  it("hides the catalog provider when the flag asks for it", () => {
    renderDeveloper({ newSettingsParams: { hideMyLedgerProvider: true } });

    expect(screen.queryByText("Set the catalog apps provider")).not.toBeInTheDocument();
    expect(screen.getByText("Allow debug apps")).toBeInTheDocument();
  });

  it("shows the Developer tab in developer mode", () => {
    renderDeveloper();

    expect(screen.getByTestId("settings-tab-developer")).toBeInTheDocument();
    expect(screen.queryByText("Legacy settings")).not.toBeInTheDocument();
  });

  it("hides the Developer tab outside developer mode, and replaces its address by General", () => {
    renderDeveloper({ developerMode: false });

    expect(screen.queryByTestId("settings-tab-developer")).not.toBeInTheDocument();
    expect(screen.queryByTestId("settings-developer")).not.toBeInTheDocument();
    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/general");
  });

  it("keeps the legacy Settings for a Developer QA page", () => {
    renderDeveloper({ initialRoute: "/settings/developer/info-state-qa" });

    expect(screen.getByText("Legacy settings")).toBeInTheDocument();
    expect(screen.queryByTestId("settings-developer")).not.toBeInTheDocument();
  });
});

describe("Developer section with newSettings off", () => {
  it("keeps the legacy Settings", () => {
    renderDeveloper({ isFlagEnabled: false });

    expect(screen.getByText("Legacy settings")).toBeInTheDocument();
    expect(screen.queryByTestId("settings-developer")).not.toBeInTheDocument();
  });
});
