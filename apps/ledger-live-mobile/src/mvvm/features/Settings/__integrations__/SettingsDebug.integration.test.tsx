import React from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import { copyToClipboard } from "@shared/clipboard";
import { getEnv, setEnv } from "@shared/env";
import { act, fireEvent, render, screen, withFlagOverrides } from "@tests/test-renderer";
import SettingsNavigator from "~/components/RootNavigator/SettingsNavigator";

jest.mock("@react-native-firebase/app", () => ({
  getApp: () => ({ options: { projectId: "ledger-live-staging" } }),
}));
jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));

const mockCopyToClipboard = jest.mocked(copyToClipboard);

async function openDebug() {
  const rendered = render(<SettingsNavigator />, {
    overrideInitialState: withFlagOverrides({ newSettings: { enabled: true } }),
  });

  await rendered.user.press(await screen.findByTestId("settings-home-debug"));
  expect(await screen.findByTestId("settings-debug")).toBeVisible();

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
  it("shows the user id from the Debug row of the home", async () => {
    const { store } = await openDebug();
    const userId = userIdSelector(store.getState()).exportUserIdForAnalytics();

    expect(screen.getByText("User ID")).toBeVisible();
    expect(screen.getByText(userId)).toBeVisible();
  });

  it("copies the user id when the row is pressed", async () => {
    const { user, store } = await openDebug();
    const userId = userIdSelector(store.getState()).exportUserIdForAnalytics();

    await user.press(screen.getByTestId("settings-debug-user-id"));

    expect(mockCopyToClipboard).toHaveBeenCalledWith(userId);
  });

  it("shows the analytics console and theme toggle rows, off by default", async () => {
    await openDebug();

    expect(screen.getByText("Allow analytics console")).toBeVisible();
    expect(screen.getByText("Display and allow opening analytics console.")).toBeVisible();
    expect(screen.getByText("Theme toggle")).toBeVisible();
    expect(screen.getByText("Display a floating overlay to quickly switch themes.")).toBeVisible();
    expect(getEnv("ANALYTICS_CONSOLE")).toBe(false);
    expect(getEnv("DEBUG_THEME")).toBe(false);
  });

  it("turns the analytics console on, and stores it in ANALYTICS_CONSOLE", async () => {
    await openDebug();

    await turn("settings-debug-analytics-console-toggle", true);

    expect(getEnv("ANALYTICS_CONSOLE")).toBe(true);
  });

  it("turns the theme toggle on, and stores it in DEBUG_THEME", async () => {
    await openDebug();

    await turn("settings-debug-theme-toggle-toggle", true);

    expect(getEnv("DEBUG_THEME")).toBe(true);
  });
});
