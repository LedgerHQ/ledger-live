import React from "react";
import { Route, Routes, useLocation } from "react-router";
import {
  getTestProviderInfo,
  removeTestProviderInfo,
} from "@ledgerhq/live-common/exchange/providers/index";
import { track } from "@shared/analytics";
import { getEnv, setEnv } from "@shared/env";
import { SettingsRoute } from "LLD/features/Settings";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import { render, screen, withFlagOverrides } from "tests/testSetup";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual<object>("@shared/analytics"),
  track: jest.fn(),
}));

const PROVIDER_INFO = JSON.stringify({
  name: "Test provider",
  publicKey: { curve: "secp256k1", data: "00ff" },
  service: { appVersion: 1, name: "swap" },
  signature: "00ff",
});

type FlagOverrides = Parameters<typeof withFlagOverrides>[0];

type RenderDeveloperOptions = Readonly<{
  isFlagEnabled?: boolean;
  developerMode?: boolean;
  newSettingsParams?: Readonly<{ hideMockAppUpdate?: boolean; hideMyLedgerProvider?: boolean }>;
  initialRoute?: string;
}>;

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
    <Routes>
      <Route
        path="/settings/*"
        element={
          <>
            <SettingsRoute legacySettings={<span>Legacy settings</span>} />
            <CurrentPath />
          </>
        }
      />
    </Routes>,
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

beforeEach(() => {
  jest.mocked(track).mockClear();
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

  it("turns Developer mode on in MANAGER_DEV_MODE, and tracks it", async () => {
    const { user } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-developer-mode-toggle"));

    expect(getEnv("MANAGER_DEV_MODE")).toBe(true);
    expect(screen.getByTestId("settings-developer-developer-mode-toggle")).toBeChecked();
    expect(track).toHaveBeenCalledWith("MANAGER_DEV_MODEEnabled");
  });

  it("stores Allow debug apps in the app store, and tracks it", async () => {
    const { user, store } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-allow-debug-apps-toggle"));

    expect(store.getState().settings.allowDebugApps).toBe(true);
    expect(screen.getByTestId("settings-developer-allow-debug-apps-toggle")).toBeChecked();
    expect(track).toHaveBeenCalledWith("AllowDebugApps");
  });

  it("stores Allow experimental apps in the app store, and tracks it", async () => {
    const { user, store } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-allow-experimental-apps-toggle"));

    expect(store.getState().settings.allowExperimentalApps).toBe(true);
    expect(track).toHaveBeenCalledWith("AllowExperimentalApps");
  });

  it("turns Mock app update on in MOCK_APP_UPDATE, and tracks it", async () => {
    const { user } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-mock-app-update-toggle"));

    expect(getEnv("MOCK_APP_UPDATE")).toBe(true);
    expect(screen.getByTestId("settings-developer-mock-app-update-toggle")).toBeChecked();
    expect(track).toHaveBeenCalledWith("MockAppUpdate");
  });

  it("stores Enable platform dev tools in the app store, and tracks it", async () => {
    const { user, store } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-enable-platform-dev-tools-toggle"));

    expect(store.getState().settings.enablePlatformDevTools).toBe(true);
    expect(screen.getByTestId("settings-developer-enable-platform-dev-tools-toggle")).toBeChecked();
    expect(track).toHaveBeenCalledWith("AllowExperimentalApps");
  });

  it("turns Exchange in Test Partner Mode on in MOCK_EXCHANGE_TEST_PARTNER", async () => {
    const { user } = renderDeveloper();

    await user.click(screen.getByTestId("settings-developer-exchange-test-partner-mode-toggle"));

    expect(getEnv("MOCK_EXCHANGE_TEST_PARTNER")).toBe(true);
    expect(
      screen.getByTestId("settings-developer-exchange-test-partner-mode-toggle"),
    ).toBeChecked();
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
