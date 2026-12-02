import React from "react";
import { Text } from "react-native";
import { userIdSelector } from "@domain/entity-client-identity";
import { trackPage } from "@shared/analytics";
import { copyToClipboard } from "@shared/clipboard";
import { getEnv, setEnv } from "@shared/env";
import { act, fireEvent, render, screen, within, withFlagOverrides } from "@tests/test-renderer";
import type { DebugSectionId } from "@features/flow-settings-debug";
import SettingsNavigator from "~/components/RootNavigator/SettingsNavigator";

jest.mock("@react-native-firebase/app", () => ({
  getApp: () => ({ options: { projectId: "ledger-live-staging" } }),
}));
jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));
jest.mock("LLM/features/DevTools/screens/DevToolsScreen", () => ({
  __esModule: true,
  default: MockDevToolsScreen,
}));

function MockDevToolsScreen({ route }: { route: { params?: { toolId?: string } } }) {
  return <Text testID="devtools-screen">{route.params?.toolId}</Text>;
}

const mockCopyToClipboard = jest.mocked(copyToClipboard);

const currentEnv = (env: string) => screen.getByText(new RegExp(`current env is "${env}"`));

const RECOVER_SIMU_FLAG = { enabled: true, params: { protectId: "protect-simu" } };

async function openDebug(flagOverrides: Parameters<typeof withFlagOverrides>[0] = {}) {
  const rendered = render(<SettingsNavigator />, {
    overrideInitialState: withFlagOverrides({ newSettings: { enabled: true }, ...flagOverrides }),
  });

  await rendered.user.press(await screen.findByTestId("settings-home-debug"));
  expect(await screen.findByTestId("settings-debug")).toBeVisible();

  return rendered;
}

async function openDebugSection(
  section: DebugSectionId,
  flagOverrides: Parameters<typeof withFlagOverrides>[0] = {},
) {
  const rendered = await openDebug(flagOverrides);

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
});

describe("Settings Debug section", () => {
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
      "Generators and destructors",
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

  it("finds a category from the search and opens it", async () => {
    const { user } = await openDebug();

    await user.type(screen.getByTestId("settings-debug-search"), "connectivity");
    await user.press(screen.getByTestId("settings-debug-section-connectivity"));

    expect(await screen.findByTestId("settings-debug-connectivity")).toBeVisible();
    expect(screen.getByText("HTTP transport")).toBeVisible();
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

  it("shows a Destructive tag on the tools that change real data", async () => {
    await openDebugSection("generators");

    expect(
      within(screen.getByTestId("settings-debug-entry-mockAccounts")).getByText("Destructive"),
    ).toBeVisible();
  });

  it("shows the running JS engine directly in the Information section", async () => {
    await openDebugSection("information");

    const row = within(screen.getByTestId("settings-debug-js-engine"));
    expect(row.getByText("JS Engine")).toBeVisible();
    expect(row.getByText(global.HermesInternal ? "Hermes" : "Jsc")).toBeVisible();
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

  it("lists the DevTools shortcuts first in Configuration, then the settings rows and the other tools", async () => {
    await openDebugSection("configuration");

    const titles = [
      "Feature flags",
      "Environment variables",
      "Coin config",
      "Allow analytics console",
      "Theme toggle",
      "Device simulation",
      "More configuration",
    ];
    const menu = within(screen.getByTestId("settings-debug-configuration"));
    const shownTitles = menu
      .getAllByText(new RegExp(`^(${titles.join("|")})$`))
      .map(node => node.props.children);

    expect(shownTitles).toEqual(titles);
  });

  it.each([
    ["featureFlags", "feature-flags"],
    ["env", "env"],
    ["coinConfig", "coin-config"],
  ])("opens DevTools on its tool from the %s row of Configuration", async (entryId, toolId) => {
    const { user } = await openDebugSection("configuration");

    await user.press(screen.getByTestId(`settings-debug-entry-${entryId}`));

    expect(await screen.findByTestId("devtools-screen")).toHaveTextContent(toolId);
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

    it("finds the row from the search and keeps it usable", async () => {
      const { user } = await openDebug({ protectServicesMobile: RECOVER_SIMU_FLAG });

      await user.type(screen.getByTestId("settings-debug-search"), "recover deeplinks");
      await turn(recoverToggle, true);

      expect(currentEnv("protect-prod")).toBeVisible();
    });
  });
});
