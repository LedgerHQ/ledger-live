import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { userIdSelector } from "@domain/entity-client-identity";
import { lockDeveloperTools, unlockDeveloperTools } from "@features/flow-settings";
import { copyToClipboard } from "@shared/clipboard";
import { getEnv, setEnv } from "@shared/env";
import { SettingsRoute } from "LLD/features/Settings";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import { render, screen, withFlagOverrides } from "tests/testSetup";

jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));

const mockCopyToClipboard = jest.mocked(copyToClipboard);

type RenderDebugOptions = Readonly<{ isFlagEnabled?: boolean; developerToolsUnlocked?: boolean }>;

function CurrentPath() {
  return <span data-testid="current-path">{useLocation().pathname}</span>;
}

function renderDebug({
  isFlagEnabled = true,
  developerToolsUnlocked = false,
}: RenderDebugOptions = {}) {
  if (developerToolsUnlocked) unlockDeveloperTools();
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
      initialRoute: "/settings/debug",
      initialState: {
        ...withFlagOverrides({ newSettings: { enabled: isFlagEnabled } }),
        settings: SETTINGS_INITIAL_STATE,
      },
    },
  );
}

beforeEach(() => {
  mockCopyToClipboard.mockReset();
  mockCopyToClipboard.mockResolvedValue(true);
});

afterEach(() => {
  lockDeveloperTools();
  setEnv("ANALYTICS_CONSOLE", false);
  setEnv("DEBUG_THEME", false);
});

describe("Debug section with newSettings on", () => {
  it("shows the analytics console and theme toggle switches, off by default", () => {
    renderDebug({ developerToolsUnlocked: true });

    expect(screen.getByText("Allow Analytics Console")).toBeInTheDocument();
    expect(screen.getByText("Theme Toggle")).toBeInTheDocument();
    expect(screen.getByTestId("settings-debug-analytics-console-toggle")).not.toBeChecked();
    expect(screen.getByTestId("settings-debug-theme-toggle-toggle")).not.toBeChecked();
  });

  it("turns the analytics console on, and stores it in ANALYTICS_CONSOLE", async () => {
    const { user } = renderDebug({ developerToolsUnlocked: true });

    await user.click(screen.getByTestId("settings-debug-analytics-console-toggle"));

    expect(getEnv("ANALYTICS_CONSOLE")).toBe(true);
    expect(screen.getByTestId("settings-debug-analytics-console-toggle")).toBeChecked();
  });

  it("turns the theme toggle on, and stores it in DEBUG_THEME", async () => {
    const { user } = renderDebug({ developerToolsUnlocked: true });

    await user.click(screen.getByTestId("settings-debug-theme-toggle-toggle"));

    expect(getEnv("DEBUG_THEME")).toBe(true);
    expect(screen.getByTestId("settings-debug-theme-toggle-toggle")).toBeChecked();
  });

  it("shows the Debug tab and the user id once the developer tools are unlocked", () => {
    const { store } = renderDebug({ developerToolsUnlocked: true });
    const userId = userIdSelector(store.getState()).exportUserIdForAnalytics();

    expect(screen.getByTestId("settings-tab-debug")).toBeInTheDocument();
    expect(screen.getByTestId("settings-debug")).toBeInTheDocument();
    expect(screen.getByText(userId)).toBeInTheDocument();
    expect(screen.queryByText("Legacy settings")).not.toBeInTheDocument();
  });

  it("copies the user id when the row is clicked", async () => {
    const { user, store } = renderDebug({ developerToolsUnlocked: true });
    const userId = userIdSelector(store.getState()).exportUserIdForAnalytics();

    await user.click(screen.getByTestId("settings-debug-user-id"));

    expect(mockCopyToClipboard).toHaveBeenCalledWith(userId);
  });

  it("hides the Debug tab while the developer tools are locked, and replaces its address by General", () => {
    renderDebug({ developerToolsUnlocked: false });

    expect(screen.queryByTestId("settings-tab-debug")).not.toBeInTheDocument();
    expect(screen.queryByTestId("settings-debug")).not.toBeInTheDocument();
    expect(screen.getByTestId("settings-tab-general")).toBeInTheDocument();
    expect(screen.getByTestId("current-path")).toHaveTextContent("/settings/general");
  });
});

describe("Debug section with newSettings off", () => {
  it("keeps the legacy Settings", () => {
    renderDebug({ isFlagEnabled: false, developerToolsUnlocked: true });

    expect(screen.getByText("Legacy settings")).toBeInTheDocument();
    expect(screen.queryByTestId("settings-debug")).not.toBeInTheDocument();
  });
});
