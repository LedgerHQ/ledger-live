import { settingsSecurityInitialState } from "@domain/entity-settings-security";
import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { userIdSelector } from "@domain/entity-client-identity";
import { trackPage } from "@shared/analytics";
import { copyToClipboard } from "@shared/clipboard";
import { getEnv, setEnv } from "@shared/env";
import { SettingsRoute } from "LLD/features/Settings";
import {
  MOCK_SERVER_TRANSPORT_STORAGE_KEY,
  mockServerKnownDevice,
} from "~/renderer/mockServerTransport";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import { setDiscreetMode } from "~/renderer/actions/settings";
import { seedMockServerKnownDevice } from "~/renderer/reducers/knownDevices";
import { Welcome } from "LLD/features/Onboarding/screens/Welcome";
import SectionDeveloper from "~/renderer/screens/settings/sections/Developer";
import { within } from "@testing-library/react";
import { fireEvent, render, screen, withFlagOverrides } from "tests/testSetup";

jest.mock("LLD/features/DynamicContent/components/BrazeProvider", () => ({
  useBraze: () => ({
    lastFetchedCards: null,
    eligibilityEvaluations: [],
    eligibilityContext: { hasFunds: false, isOnboarded: true, hasStax: false },
    injectDebugContentCard: () => {},
  }),
}));
jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));

const mockSetProvider = jest.fn();
jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual<object>("@ledgerhq/live-dmk-desktop"),
  getDeviceManagementKit: () => ({ setProvider: mockSetProvider }),
}));

jest.mock("LLD/features/DevTools/screens/DevToolsScreen", () => ({
  __esModule: true,
  default: (props: { onClose: () => void }) => {
    return (
      <button type="button" onClick={props.onClose}>
        DevTools screen
      </button>
    );
  },
}));

const mockCopyToClipboard = jest.mocked(copyToClipboard);

type RenderDebugOptions = Readonly<{
  isFlagEnabled?: boolean;
  flagOverrides?: Parameters<typeof withFlagOverrides>[0];
  developerMode?: boolean;
  route?: string;
  legacySettings?: React.ReactNode;
}>;

const productName = (modelId: DeviceModelId) =>
  getDeviceModel(modelId).productName.replace(/\u00a0/g, " ");

function CurrentPath() {
  return <span data-testid="current-path">{useLocation().pathname}</span>;
}

function renderDebug({
  isFlagEnabled = true,
  flagOverrides = {},
  developerMode = true,
  route = "/settings/debug",
  legacySettings = <span>Legacy settings</span>,
}: RenderDebugOptions = {}) {
  return render(
    <Routes>
      <Route
        path="/settings/*"
        element={
          <>
            <SettingsRoute legacySettings={legacySettings} />
            <CurrentPath />
          </>
        }
      />
      <Route path="/onboarding" element={<Welcome />} />
    </Routes>,
    {
      initialRoute: route,
      initialState: {
        ...withFlagOverrides({ newSettings: { enabled: isFlagEnabled }, ...flagOverrides }),
        settings: { ...SETTINGS_INITIAL_STATE, developerMode, hasCompletedOnboarding: true },
      },
    },
  );
}

beforeEach(() => {
  jest.mocked(trackPage).mockClear();
  mockCopyToClipboard.mockReset();
  mockCopyToClipboard.mockResolvedValue(true);
});

afterEach(() => {
  setEnv("ANALYTICS_CONSOLE", false);
  setEnv("DEBUG_THEME", false);
  setEnv("MOCK_SERVER_TRANSPORT", false);
  window.localStorage.removeItem(MOCK_SERVER_TRANSPORT_STORAGE_KEY);
  setEnv("SCAN_FOR_INVALID_PATHS", false);
  setEnv("FORCE_PROVIDER", 1);
  setEnv("EIP1559_MINIMUM_FEES_GATE", true);
  setEnv("EIP1559_PRIORITY_FEE_LOWER_GATE", 0.85);
  setEnv("EIP1559_BASE_FEE_MULTIPLIER", 1.6);
  setEnv("ENABLE_NETWORK_LOGS", false);
});

describe("Debug hub with newSettings on", () => {
  it("sends no page view", () => {
    renderDebug();

    expect(trackPage).not.toHaveBeenCalled();
  });

  it("lists only the sections that have something to show on desktop", () => {
    renderDebug();

    [
      "Devtools",
      "Features and flows",
      "Configuration",
      "Debugging",
      "Connectivity",
      "Information",
      "Mock accounts",
    ].forEach(title => expect(screen.getByText(title)).toBeInTheDocument());
    expect(screen.queryByText("Performance")).not.toBeInTheDocument();
  });

  it("switches the hub between a list of rows and a grid of tiles", async () => {
    const { user } = renderDebug();
    const layout = (name: "Grid" | "List") => screen.getByRole("radio", { name });

    expect(layout("List")).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByTestId("settings-debug-tile-generators")).not.toBeInTheDocument();

    await user.click(layout("Grid"));
    expect(screen.getByTestId("settings-debug-tile-generators")).toBeInTheDocument();
    expect(screen.queryByTestId("settings-debug-section-generators")).not.toBeInTheDocument();

    await user.click(layout("List"));
    await user.click(screen.getByTestId("settings-debug-section-generators"));
    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/debug/generators");
  });

  it("tags the tools that erase data", () => {
    renderDebug({ route: "/settings/debug/generators" });

    expect(
      within(screen.getByTestId("settings-debug-entry-mockAccounts")).getByText("Erases data"),
    ).toBeVisible();
  });

  it("forgets known devices only after confirmation and preserves settings", async () => {
    const confirm = jest
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    try {
      const { user, store } = renderDebug({ route: "/settings/debug/debugging" });
      store.dispatch(seedMockServerKnownDevice(mockServerKnownDevice("nanoX")));
      const row = screen.getByText("Forget all seed devices");
      await user.click(row);
      expect(store.getState().knownDevices.knownDevices).toHaveLength(1);
      await user.click(row);
      expect(store.getState().knownDevices.knownDevices).toHaveLength(0);
      expect(store.getState().settings.developerMode).toBe(true);
    } finally {
      confirm.mockRestore();
    }
  });

  it("opens the onboarding welcome screen only after confirming the settings reset", async () => {
    const confirm = jest
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    try {
      const { user, store } = renderDebug({ route: "/settings/debug/debugging" });
      store.dispatch(setDiscreetMode(!settingsSecurityInitialState.hideBalance));
      const row = screen.getByText("Restore all settings to their default values");
      await user.click(row);
      expect(store.getState().settingsSecurity.hideBalance).toBe(
        !settingsSecurityInitialState.hideBalance,
      );
      expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/debug/debugging");
      await user.click(row);
      expect(store.getState().settingsSecurity.hideBalance).toBe(
        settingsSecurityInitialState.hideBalance,
      );
      expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
      expect(screen.getByRole("button", { name: /get started/i })).toBeVisible();
    } finally {
      confirm.mockRestore();
    }
  });

  it("falls back to the hub for a section desktop does not have", () => {
    renderDebug({ route: "/settings/debug/performance" });

    expect(screen.getByTestId("settings-debug")).toBeInTheDocument();
    expect(screen.queryByTestId("settings-debug-performance")).not.toBeInTheDocument();
  });

  it("opens the custom lock-screen tool and returns to Features and flows", async () => {
    const { user } = renderDebug({ route: "/settings/debug/featuresAndFlows" });

    await user.click(screen.getByTestId("settings-debug-entry-customLockScreen"));
    expect(screen.getByTestId("current-path")).toHaveTextContent(
      /^\/settings\/debug\/customLockScreen$/,
    );
    expect(screen.getByText("Ledger Stax")).toBeVisible();
    expect(screen.getByRole("button", { name: "Test lock screen" })).toBeVisible();
    expect(screen.getByText("Graphical assets")).toBeVisible();
    await user.click(screen.getByLabelText("Back"));
    expect(screen.getByTestId("current-path")).toHaveTextContent(
      "/settings/debug/featuresAndFlows",
    );
  });

  describe.each([
    ["custom-lock-screen-qa", "customLockScreen", "Test lock screen"],
    ["device-onboarding-qa", "deviceOnboarding", "Connect"],
  ])("legacy Developer route %s", (slug, tool, action) => {
    it.each([true, false])(
      "opens the tool and returns to its menu with newSettings=%s",
      async isFlagEnabled => {
        const legacyPath = `/settings/developer/${slug}`;
        const { user } = renderDebug({
          isFlagEnabled,
          route: legacyPath,
          legacySettings: (
            <Routes>
              <Route path="developer/*" element={<SectionDeveloper />} />
            </Routes>
          ),
        });

        expect(screen.getByTestId("current-path").textContent).toBe(
          isFlagEnabled ? `/settings/debug/${tool}` : legacyPath,
        );
        expect(screen.getByRole("button", { name: action })).toBeVisible();
        await user.click(screen.getByRole("button", { name: "Back" }));
        expect(screen.getByTestId("current-path").textContent).toBe(
          isFlagEnabled ? "/settings/debug/featuresAndFlows" : "/settings/developer",
        );
      },
    );
  });

  it("opens a section at its own address", async () => {
    const { user } = renderDebug();

    await user.click(screen.getByTestId("settings-debug-section-featuresAndFlows"));

    expect(screen.getByTestId("current-path")).toHaveTextContent(
      "/settings/debug/featuresAndFlows",
    );
    expect(screen.getByText("Large-screen upsell")).toBeInTheDocument();
    expect(screen.queryByText("Swap")).not.toBeInTheDocument();
  });

  it("lists the desktop tools of Features and flows", () => {
    renderDebug({ route: "/settings/debug/featuresAndFlows" });

    expect(screen.getByText("(16)")).toBeVisible();
    [
      "Product and release tours",
      "Install set of apps",
      "Post-onboarding",
      "Lotties",
      "Device Intent Executor",
      "Info state playground",
      "Device action content playground",
      "Device onboarding",
      "OS updates",
      "Large-screen upsell",
      "Device simulation",
      "Braze content cards",
      "Generic awareness modal",
      "Analytics consent QA",
    ].forEach(title => expect(screen.getByText(title)).toBeVisible());
  });

  it("opens the Braze tools dialog from Braze content cards and stays on the section", async () => {
    const { user } = renderDebug({ route: "/settings/debug/featuresAndFlows" });

    await user.click(screen.getByTestId("settings-debug-entry-contentCards"));

    expect(await screen.findByTestId("braze-tools-dialog")).toBeVisible();
    expect(screen.getByTestId("current-path")).toHaveTextContent(
      "/settings/debug/featuresAndFlows",
    );
    expect(screen.queryByTestId("settings-debug-page")).not.toBeInTheDocument();
  });

  it("offers Load app.json in the same container as Generate mock accounts", () => {
    renderDebug({ route: "/settings/debug/generators" });
    const mockAccounts = within(screen.getByTestId("settings-debug-generators"));

    expect(mockAccounts.getByText("Generate mock accounts")).toBeVisible();
    expect(mockAccounts.getByText("Load app.json")).toBeVisible();
    expect(screen.getByText("(2)")).toBeVisible();
  });

  it("does not offer Load app.json in the hub nor in the other sections", () => {
    const { unmount } = renderDebug();
    expect(screen.queryByText("Load app.json")).not.toBeInTheDocument();
    unmount();

    renderDebug({ route: "/settings/debug/featuresAndFlows" });
    expect(screen.queryByText("Load app.json")).not.toBeInTheDocument();
  });

  it.each([
    ["startTour", "Product and release tours", "Q2 Tour"],
    ["lottie", "Lotties", "Showing 'enterPinCode'"],
    ["deviceIntentExecutor", "Device Intent Executor", "Orchestration mode"],
    ["connectNewDevice", "Connect new device", "Mount ConnectNewDevice"],
    ["infoState", "Info state playground", "Open tone cycle preview"],
    ["deviceActionContent", "Device action content playground", "Device tag: On"],
    ["largeScreenUpsell", "Large-screen upsell", "Will it show?"],
    ["deviceSimulation", "Device simulation", "Reset device history"],
    ["genericAwarenessModal", "Generic awareness modal", "Saved QA content cards"],
    ["analyticsConsentQa", "Analytics consent", "What happens now?"],
    ["postOnboarding", "Post-onboarding", "Open post onboarding hub"],
  ])(
    "opens %s in a page of the new Settings framed with its title",
    async (tool, title, content) => {
      const { user } = renderDebug({ route: "/settings/debug/featuresAndFlows" });

      await user.click(screen.getByTestId(`settings-debug-entry-${tool}`));

      expect(screen.getByTestId("current-path")).toHaveTextContent(`/settings/debug/${tool}`);
      const toolPage = screen.getByTestId(`settings-debug-tool-${tool}`);
      expect(screen.getByTestId("settings-debug-page")).toContainElement(toolPage);
      expect(toolPage).toHaveTextContent(title);
      expect(toolPage).toHaveTextContent(content);
      expect(screen.getAllByLabelText("Back")).toHaveLength(1);
    },
  );

  it("previews the desktop animations of the selected device model", async () => {
    const { user } = renderDebug({ route: "/settings/debug/lottie" });
    const summary = screen.getByTestId("settings-debug-lottie-summary");
    expect(screen.getByTestId("settings-debug-tool-lottie")).toContainElement(summary);
    expect(summary).toHaveTextContent(
      `Showing 'enterPinCode' for ${productName(DeviceModelId.stax)}`,
    );

    await user.click(screen.getByRole("combobox", { name: "Device model" }));
    fireEvent.click(await screen.findByRole("option", { name: productName(DeviceModelId.nanoSP) }));

    expect(summary).toHaveTextContent(
      `Showing 'enterPinCode' for ${productName(DeviceModelId.nanoSP)}`,
    );
  });

  it.each([
    [
      "from its section",
      "/settings/debug",
      ["settings-debug-section-featuresAndFlows", "settings-debug-entry-lottie"],
    ],
    ["at its address", "/settings/debug/largeScreenUpsell", []],
  ])(
    "goes back from a tool opened %s to its section, then to the hub",
    async (_, route, clicks) => {
      const { user } = renderDebug({ route });
      for (const testId of clicks) await user.click(screen.getByTestId(testId));

      await user.click(screen.getByLabelText("Back"));
      expect(screen.getByTestId("current-path")).toHaveTextContent(
        "/settings/debug/featuresAndFlows",
      );
      expect(screen.getByTestId("settings-debug-featuresAndFlows")).toBeInTheDocument();

      await user.click(screen.getByLabelText("Back"));
      expect(screen.getByTestId("current-path")).toHaveTextContent(/^\/settings\/debug$/);
      expect(screen.getByTestId("settings-debug")).toBeInTheDocument();
    },
  );

  it("opens DevTools inside the Debug section from the Devtools row", async () => {
    const { user } = renderDebug();

    await user.click(screen.getByTestId("settings-debug-section-devtools"));

    expect(await screen.findByText("DevTools screen")).toBeInTheDocument();
    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/debug/devTools");
    expect(screen.getByTestId("settings-debug-devtools")).toBeInTheDocument();
  });

  it("goes back to Configuration when DevTools opened from its Feature flags row closes", async () => {
    const { user } = renderDebug({ route: "/settings/debug/configuration" });

    await user.click(screen.getByTestId("settings-debug-entry-featureFlags"));
    await user.click(await screen.findByText("DevTools screen"));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/debug/configuration");
    expect(screen.getByTestId("settings-debug-entry-featureFlags")).toBeInTheDocument();
  });

  it("finds a tool from the search and keeps it usable", async () => {
    const { user } = renderDebug();

    await user.type(screen.getByTestId("settings-debug-search"), "theme toggle");
    await user.click(screen.getByTestId("settings-debug-theme-toggle-toggle"));

    expect(getEnv("DEBUG_THEME")).toBe(true);
  });

  it("excludes results matching only a category title", async () => {
    const { user } = renderDebug();

    await user.type(screen.getByTestId("settings-debug-search"), "fe");

    expect(screen.getByTestId("settings-debug-entry-featureFlags")).toBeVisible();
    expect(screen.queryByTestId("settings-debug-section-featuresAndFlows")).toBeNull();
    expect(screen.queryByTestId("settings-debug-entry-snackbars")).toBeNull();
  });

  it("opens the Developer page from an entry that has no screen of its own", async () => {
    const { user } = renderDebug({ route: "/settings/debug/configuration" });

    await user.click(screen.getByTestId("settings-debug-entry-moreConfiguration"));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/developer");
    expect(screen.queryByText("Legacy settings")).not.toBeInTheDocument();
  });
});

describe("Debug section with newSettings on", () => {
  it("shows the analytics console and theme toggle switches of Configuration, off by default", () => {
    renderDebug({ route: "/settings/debug/configuration" });

    expect(screen.getByText("Allow analytics console")).toBeInTheDocument();
    expect(screen.getByText("Theme toggle")).toBeInTheDocument();
    expect(screen.getByTestId("settings-debug-analytics-console-toggle")).not.toBeChecked();
    expect(screen.getByTestId("settings-debug-theme-toggle-toggle")).not.toBeChecked();
  });

  it("turns the analytics console on, and stores it in ANALYTICS_CONSOLE", async () => {
    const { user } = renderDebug({ route: "/settings/debug/configuration" });

    await user.click(screen.getByTestId("settings-debug-analytics-console-toggle"));

    expect(getEnv("ANALYTICS_CONSOLE")).toBe(true);
    expect(screen.getByTestId("settings-debug-analytics-console-toggle")).toBeChecked();
  });

  it("turns the theme toggle on, and stores it in DEBUG_THEME", async () => {
    const { user } = renderDebug({ route: "/settings/debug/configuration" });

    await user.click(screen.getByTestId("settings-debug-theme-toggle-toggle"));

    expect(getEnv("DEBUG_THEME")).toBe(true);
    expect(screen.getByTestId("settings-debug-theme-toggle-toggle")).toBeChecked();
  });

  it("shows the Debug tab and the user id in developer mode", () => {
    const { store } = renderDebug({ route: "/settings/debug/information" });
    const userId = userIdSelector(store.getState()).exportUserIdForAnalytics();

    expect(screen.getByTestId("settings-tab-debug")).toBeInTheDocument();
    expect(screen.getByTestId("settings-debug-information")).toBeInTheDocument();
    expect(screen.getByText(userId)).toBeInTheDocument();
    expect(screen.queryByText("Legacy settings")).not.toBeInTheDocument();
  });

  it("copies the user id when the row is clicked", async () => {
    const { user, store } = renderDebug({ route: "/settings/debug/information" });
    const userId = userIdSelector(store.getState()).exportUserIdForAnalytics();

    await user.click(screen.getByTestId("settings-debug-user-id"));

    expect(mockCopyToClipboard).toHaveBeenCalledWith(userId);
  });

  it("hides the Debug tab outside developer mode, and replaces its address by General", () => {
    renderDebug({ developerMode: false });

    expect(screen.queryByTestId("settings-tab-debug")).not.toBeInTheDocument();
    expect(screen.queryByTestId("settings-debug")).not.toBeInTheDocument();
    expect(screen.getByTestId("settings-tab-general")).toBeInTheDocument();
    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/general");
  });
});

const currentEnv = (env: string) => screen.getByText(new RegExp(`current env is "${env}"`));

describe("Ledger Recover deeplinks environment", () => {
  const route = "/settings/debug/configuration";
  const flagOverrides = {
    protectServicesDesktop: { enabled: true, params: { protectId: "protect-simu" } },
  };
  const toggleTestId = "settings-debug-recover-deeplinks-toggle";

  it("shows the row in Configuration with the environment of the Recover flag", () => {
    renderDebug({ route, flagOverrides });

    expect(screen.getByText("Ledger Recover deeplinks environment")).toBeInTheDocument();
    expect(currentEnv("protect-simu")).toBeInTheDocument();
    expect(screen.getByTestId(toggleTestId)).not.toBeChecked();
  });

  it("moves the Recover flag to the production deeplinks, and back to the flag of the build", async () => {
    const { user } = renderDebug({ route, flagOverrides });

    await user.click(screen.getByTestId(toggleTestId));
    expect(currentEnv("protect-prod")).toBeInTheDocument();
    expect(screen.getByTestId(toggleTestId)).toBeChecked();

    await user.click(screen.getByTestId(toggleTestId));
    expect(currentEnv("protect-simu")).toBeInTheDocument();
    expect(screen.getByTestId(toggleTestId)).not.toBeChecked();
  });

  it("finds the row from the search and keeps it usable", async () => {
    const { user } = renderDebug({ flagOverrides });

    await user.type(screen.getByTestId("settings-debug-search"), "recover deeplinks");
    await user.click(screen.getByTestId(toggleTestId));

    expect(currentEnv("protect-prod")).toBeInTheDocument();
  });
});

describe("Mock server transport", () => {
  const route = "/settings/debug/connectivity";
  const toggleTestId = "settings-debug-mock-server-transport-toggle";
  const mockReloadRenderer = jest.fn();

  beforeEach(() => {
    mockReloadRenderer.mockClear();
    window.api = { reloadRenderer: mockReloadRenderer } as never;
  });

  it("shows the toggle in Connectivity, off by default", () => {
    renderDebug({ route });

    expect(screen.getByTestId("settings-debug-connectivity")).toBeInTheDocument();
    expect(screen.getByText("Mock server transport")).toBeInTheDocument();
    expect(screen.getByTestId(toggleTestId)).not.toBeChecked();
  });

  it("turns the transport on, stores it and reloads so the boot path re-runs", async () => {
    const { user } = renderDebug({ route });

    await user.click(screen.getByTestId(toggleTestId));

    expect(getEnv("MOCK_SERVER_TRANSPORT")).toBe(true);
    expect(window.localStorage.getItem(MOCK_SERVER_TRANSPORT_STORAGE_KEY)).toBe("1");
    expect(mockReloadRenderer).toHaveBeenCalledTimes(1);
  });

  it("stores a zero when turned back off", async () => {
    setEnv("MOCK_SERVER_TRANSPORT", true);
    const { user } = renderDebug({ route });

    await user.click(screen.getByTestId(toggleTestId));

    expect(getEnv("MOCK_SERVER_TRANSPORT")).toBe(false);
    expect(window.localStorage.getItem(MOCK_SERVER_TRANSPORT_STORAGE_KEY)).toBe("0");
  });

  it("finds the toggle from the search", async () => {
    const { user } = renderDebug();

    await user.type(screen.getByTestId("settings-debug-search"), "mock server transport");

    expect(screen.getByTestId(toggleTestId)).toBeInTheDocument();
  });
});

describe("Configuration rows moved from the Experimental settings", () => {
  const route = "/settings/debug/configuration";

  it("shows them in Configuration with the values of their env variables", () => {
    renderDebug({ route });

    [
      "Extended account search",
      "My Ledger provider",
      "Deactivate EIP1559 minimum priority fee gate",
      "Custom priority fee gate",
      "Enable network logs",
    ].forEach(title => expect(screen.getByText(title)).toBeVisible());
    expect(screen.getByTestId("settings-debug-extended-account-search-toggle")).not.toBeChecked();
    expect(screen.getByTestId("settings-debug-eip1559-minimum-fees-gate-toggle")).not.toBeChecked();
    expect(screen.getByTestId("settings-debug-network-logs-toggle")).not.toBeChecked();
    expect(screen.getByTestId("settings-debug-force-provider-input")).toHaveValue("1");
    expect(screen.getByTestId("settings-debug-eip1559-priority-fee-lower-gate-input")).toHaveValue(
      "85",
    );
  });

  it.each([
    ["settings-debug-extended-account-search-toggle", "SCAN_FOR_INVALID_PATHS", true],
    ["settings-debug-eip1559-minimum-fees-gate-toggle", "EIP1559_MINIMUM_FEES_GATE", false],
    ["settings-debug-network-logs-toggle", "ENABLE_NETWORK_LOGS", true],
  ] as const)("writes %s to %s", async (toggleTestId, envName, expected) => {
    const { user } = renderDebug({ route });

    await user.click(screen.getByTestId(toggleTestId));

    expect(getEnv(envName)).toBe(expected);
    expect(screen.getByTestId(toggleTestId)).toBeChecked();
  });

  it("steps the My Ledger provider up and stores it in FORCE_PROVIDER", async () => {
    const { user } = renderDebug({ route });

    await user.click(screen.getByTestId("settings-debug-force-provider-increment"));

    expect(getEnv("FORCE_PROVIDER")).toBe(2);
    expect(mockSetProvider).toHaveBeenCalledWith(2);
    expect(screen.getByTestId("settings-debug-force-provider-input")).toHaveValue("2");
  });

  it("stores the priority fee gate percentage as a ratio", async () => {
    const { user } = renderDebug({ route });

    await user.click(
      screen.getByTestId("settings-debug-eip1559-priority-fee-lower-gate-decrement"),
    );

    expect(getEnv("EIP1559_PRIORITY_FEE_LOWER_GATE")).toBe(0.84);
  });

  it("steps the base fee multiplier up by 0.1", async () => {
    const { user } = renderDebug({ route });

    await user.click(screen.getByTestId("settings-debug-eip1559-base-fee-multiplier-increment"));

    expect(getEnv("EIP1559_BASE_FEE_MULTIPLIER")).toBe(1.7);
    expect(screen.getByTestId("settings-debug-eip1559-base-fee-multiplier-input")).toHaveValue(
      "1.7",
    );
  });

  it("stores a decimal typed in the base fee multiplier field", async () => {
    const { user } = renderDebug({ route });
    const input = screen.getByTestId("settings-debug-eip1559-base-fee-multiplier-input");

    await user.clear(input);
    await user.type(input, "2.5{Enter}");

    expect(getEnv("EIP1559_BASE_FEE_MULTIPLIER")).toBe(2.5);
  });

  it("finds network logs from the search and keeps it usable", async () => {
    const { user } = renderDebug();

    await user.type(screen.getByTestId("settings-debug-search"), "network logs");
    await user.click(screen.getByTestId("settings-debug-network-logs-toggle"));

    expect(getEnv("ENABLE_NETWORK_LOGS")).toBe(true);
  });

  it("hides My Ledger provider in Configuration and search when hideMyLedgerProvider is true", async () => {
    const flagOverrides = {
      newSettings: { enabled: true, params: { hideMyLedgerProvider: true } },
    };
    const { user } = renderDebug({ flagOverrides });

    await user.type(screen.getByTestId("settings-debug-search"), "provider");

    expect(screen.queryByText("My Ledger provider")).not.toBeInTheDocument();
    expect(screen.getByTestId("settings-debug-search-empty")).toBeVisible();

    await user.clear(screen.getByTestId("settings-debug-search"));
    await user.click(screen.getByTestId("settings-debug-section-configuration"));

    expect(screen.queryByText("My Ledger provider")).not.toBeInTheDocument();
    expect(screen.getByText("Enable network logs")).toBeVisible();
  });
});

describe("Debug section with newSettings off", () => {
  it("keeps the legacy Settings", () => {
    renderDebug({ isFlagEnabled: false });

    expect(screen.getByText("Legacy settings")).toBeInTheDocument();
    expect(screen.queryByTestId("settings-debug")).not.toBeInTheDocument();
  });
});
