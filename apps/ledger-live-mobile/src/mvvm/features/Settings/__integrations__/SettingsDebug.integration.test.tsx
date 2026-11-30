import React from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import { copyToClipboard } from "@shared/clipboard";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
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

beforeEach(() => {
  mockCopyToClipboard.mockReset();
  mockCopyToClipboard.mockResolvedValue(true);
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
});
