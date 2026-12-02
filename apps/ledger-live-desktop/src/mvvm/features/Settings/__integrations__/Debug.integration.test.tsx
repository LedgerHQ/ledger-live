import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { userIdSelector } from "@domain/entity-client-identity";
import { trackPage } from "@shared/analytics";
import { copyToClipboard } from "@shared/clipboard";
import { getEnv, setEnv } from "@shared/env";
import { SettingsRoute } from "LLD/features/Settings";
import { MOCK_SERVER_TRANSPORT_STORAGE_KEY } from "~/renderer/mockServerTransport";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import SectionDeveloper from "~/renderer/screens/settings/sections/Developer";
import { within } from "@testing-library/react";
import { fireEvent, render, screen, withFlagOverrides } from "tests/testSetup";

jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));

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
      <Route path="/devtools" element={<span>DevTools screen</span>} />
    </Routes>,
    {
      initialRoute: route,
      initialState: {
        ...withFlagOverrides({ newSettings: { enabled: isFlagEnabled }, ...flagOverrides }),
        settings: { ...SETTINGS_INITIAL_STATE, developerMode },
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
      "Connectivity",
      "Information",
      "Mock accounts",
    ].forEach(title => expect(screen.getByText(title)).toBeInTheDocument());
    ["Debugging", "Performance"].forEach(title =>
      expect(screen.queryByText(title)).not.toBeInTheDocument(),
    );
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

  it("falls back to the hub for a section desktop does not have", () => {
    renderDebug({ route: "/settings/debug/debugging" });

    expect(screen.getByTestId("settings-debug")).toBeInTheDocument();
    expect(screen.queryByTestId("settings-debug-debugging")).not.toBeInTheDocument();
  });

  it("opens the custom lock-screen tool and returns to Features and flows", async () => {
    const { user } = renderDebug({
      route: "/settings/debug/featuresAndFlows",
      legacySettings: (
        <Routes>
          <Route path="developer/*" element={<SectionDeveloper />} />
        </Routes>
      ),
    });

    await user.click(screen.getByTestId("settings-debug-entry-customLockScreen"));
    expect(screen.getByText("Ledger Stax")).toBeVisible();
    expect(screen.getByRole("button", { name: "Test lock screen" })).toBeVisible();
    expect(screen.getByText("Graphical assets")).toBeVisible();
    await user.click(screen.getByLabelText("Back"));
    expect(screen.getByTestId("current-path")).toHaveTextContent(
      "/settings/debug/featuresAndFlows",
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

  it("offers Load app.json in the same container as Generate mock accounts", () => {
    renderDebug({ route: "/settings/debug/generators" });
    const mockAccounts = within(screen.getByTestId("settings-debug-generators"));

    expect(mockAccounts.getByText("Generate mock accounts")).toBeVisible();
    expect(mockAccounts.getByText("Load app.json")).toBeVisible();
  });

  it("does not offer Load app.json in the hub nor in the other sections", () => {
    const { unmount } = renderDebug();
    expect(screen.queryByText("Load app.json")).not.toBeInTheDocument();
    unmount();

    renderDebug({ route: "/settings/debug/featuresAndFlows" });
    expect(screen.queryByText("Load app.json")).not.toBeInTheDocument();
  });

  it("opens the Lottie debugger inside the new Settings from the Lotties row", async () => {
    const { user } = renderDebug({ route: "/settings/debug/featuresAndFlows" });

    await user.click(screen.getByTestId("settings-debug-entry-lottie"));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/debug/lottie");
    expect(screen.getByTestId("settings-debug-lottie")).toBeInTheDocument();
    expect(screen.queryByText("Legacy settings")).not.toBeInTheDocument();
  });

  it("frames a Debug page with the title of its tool in the new Settings", () => {
    renderDebug({ route: "/settings/debug/lottie" });

    const toolPage = screen.getByTestId("settings-debug-tool-lottie");
    expect(screen.getByTestId("settings-debug-page")).toContainElement(toolPage);
    expect(toolPage).toHaveTextContent("Lotties");
    expect(toolPage).toContainElement(screen.getByTestId("settings-debug-lottie"));
  });

  it("previews the desktop animations of the selected device model", async () => {
    const { user } = renderDebug({ route: "/settings/debug/lottie" });
    const summary = screen.getByTestId("settings-debug-lottie-summary");
    expect(summary).toHaveTextContent(
      `Showing 'enterPinCode' for ${productName(DeviceModelId.stax)}`,
    );

    await user.click(screen.getByRole("combobox", { name: "Device model" }));
    fireEvent.click(await screen.findByRole("option", { name: productName(DeviceModelId.nanoSP) }));

    expect(summary).toHaveTextContent(
      `Showing 'enterPinCode' for ${productName(DeviceModelId.nanoSP)}`,
    );
  });

  it("goes back from a tool to its section, then to the hub, without coming back to the tool", async () => {
    const { user } = renderDebug();
    await user.click(screen.getByTestId("settings-debug-section-featuresAndFlows"));
    await user.click(screen.getByTestId("settings-debug-entry-lottie"));

    await user.click(screen.getByLabelText("Back"));
    expect(screen.getByTestId("current-path")).toHaveTextContent(
      "/settings/debug/featuresAndFlows",
    );
    expect(screen.getByTestId("settings-debug-featuresAndFlows")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Back"));
    expect(screen.getByTestId("current-path")).toHaveTextContent(/^\/settings\/debug$/);
    expect(screen.getByTestId("settings-debug")).toBeInTheDocument();
    expect(screen.queryByTestId("settings-debug-tool-lottie")).not.toBeInTheDocument();
  });

  it("goes back to the section of a tool opened at its own address, then to the hub", async () => {
    const { user } = renderDebug({ route: "/settings/debug/largeScreenUpsell" });

    await user.click(screen.getByLabelText("Back"));
    expect(screen.getByTestId("current-path")).toHaveTextContent(
      "/settings/debug/featuresAndFlows",
    );
    expect(screen.getByTestId("settings-debug-featuresAndFlows")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Back"));
    expect(screen.getByTestId("current-path")).toHaveTextContent(/^\/settings\/debug$/);
  });

  it.each([
    ["deviceIntentExecutor", "Device Intent Executor"],
    ["largeScreenUpsell", "Large-screen upsell"],
    ["analyticsConsentQa", "Analytics consent"],
  ])("opens %s inside the new Settings and not in the legacy page", async (tool, title) => {
    const { user } = renderDebug({ route: "/settings/debug/featuresAndFlows" });

    await user.click(screen.getByTestId(`settings-debug-entry-${tool}`));

    expect(screen.getByTestId("current-path")).toHaveTextContent(`/settings/debug/${tool}`);
    expect(screen.queryByText("Legacy settings")).not.toBeInTheDocument();
    const toolPage = screen.getByTestId(`settings-debug-tool-${tool}`);
    expect(screen.getByTestId("settings-debug-page")).toContainElement(toolPage);
    expect(toolPage).toHaveTextContent(title);
    expect(screen.getAllByLabelText("Back")).toHaveLength(1);
    expect(screen.queryByTestId(`settings-debug-entry-${tool}`)).not.toBeInTheDocument();
  });

  it("opens DevTools directly from the Devtools row", async () => {
    const { user } = renderDebug();

    await user.click(screen.getByTestId("settings-debug-section-devtools"));

    expect(screen.getByText("DevTools screen")).toBeInTheDocument();
  });

  it("goes back to the hub with the arrow of a section", async () => {
    const { user } = renderDebug({ route: "/settings/debug/featuresAndFlows" });

    await user.click(screen.getByLabelText("Back"));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/debug");
    expect(screen.getByTestId("settings-debug")).toBeInTheDocument();
  });

  it("finds a tool from the search and keeps it usable", async () => {
    const { user } = renderDebug();

    await user.type(screen.getByTestId("settings-debug-search"), "theme toggle");
    await user.click(screen.getByTestId("settings-debug-theme-toggle-toggle"));

    expect(getEnv("DEBUG_THEME")).toBe(true);
  });

  it("finds a category from the search and opens it", async () => {
    const { user } = renderDebug();

    await user.type(screen.getByTestId("settings-debug-search"), "mock accounts");
    await user.click(screen.getByTestId("settings-debug-section-generators"));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/debug/generators");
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

describe("Debug section with newSettings off", () => {
  it("keeps the legacy Settings", () => {
    renderDebug({ isFlagEnabled: false });

    expect(screen.getByText("Legacy settings")).toBeInTheDocument();
    expect(screen.queryByTestId("settings-debug")).not.toBeInTheDocument();
  });
});
