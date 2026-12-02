import React from "react";
import { renderWithReactQuery, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
import SettingsNavigator from "~/components/RootNavigator/SettingsNavigator";
import { ScreenName } from "~/const";

jest.mock("@react-native-firebase/app", () => ({
  getApp: () => ({ options: { projectId: "ledger-live-staging" } }),
}));

// The jest mock of react-native-screens also renders the native header that the app hides
// behind the Lumen one, so the first match is the nav bar on screen.
const getNavBarTitle = () => screen.getAllByTestId("navigation-header-title")[0];

type LegacyScreenName =
  | ScreenName.GeneralSettings
  | ScreenName.AccountsSettings
  | ScreenName.AboutSettings
  | ScreenName.NotificationsSettings
  | ScreenName.HelpSettings;

function renderLegacyScreen(screenName: LegacyScreenName, isNewSettingsEnabled: boolean) {
  return renderWithReactQuery(<SettingsNavigator />, {
    overrideInitialState: withFlagOverrides({ newSettings: { enabled: isNewSettingsEnabled } }),
    navigationInitialState: {
      index: 1,
      routes: [{ name: ScreenName.SettingsScreen }, { name: screenName }],
    },
  });
}

describe("Settings entry points with the new Settings on", () => {
  it.each([
    [ScreenName.GeneralSettings, "general", "General"],
    [ScreenName.AccountsSettings, "assetManagement", "Asset management"],
    [ScreenName.AboutSettings, "about", "About"],
    [ScreenName.NotificationsSettings, "notifications", "Notifications"],
  ] as const)("opens %s on the new %s section", async (screenName, section, title) => {
    renderLegacyScreen(screenName, true);

    expect(await screen.findByTestId(`settings-section-${section}`)).toBeVisible();
    expect(getNavBarTitle()).toHaveTextContent(title);
  });

  it("opens the Help screen of My Wallet for the Help address", async () => {
    renderLegacyScreen(ScreenName.HelpSettings, true);

    expect(await screen.findByTestId("my-wallet-help-screen")).toBeVisible();
    expect(getNavBarTitle()).toHaveTextContent("Help");
  });

  it("goes back to the new home from a section opened by its legacy address", async () => {
    const { user } = renderLegacyScreen(ScreenName.AccountsSettings, true);

    expect(await screen.findByTestId("settings-section-assetManagement")).toBeVisible();
    await user.press(screen.getAllByLabelText("Back").at(-1)!);

    await waitFor(() => expect(screen.getByTestId("settings-home")).toBeVisible());
  });
});

describe("Settings entry points with the new Settings off", () => {
  it.each([
    [ScreenName.GeneralSettings, "general"],
    [ScreenName.AccountsSettings, "assetManagement"],
    [ScreenName.AboutSettings, "about"],
    [ScreenName.NotificationsSettings, "notifications"],
  ] as const)("keeps the legacy %s screen", async (screenName, section) => {
    renderLegacyScreen(screenName, false);

    expect(await screen.findAllByTestId("navigation-header-back-button")).not.toHaveLength(0);
    expect(screen.queryByTestId(`settings-section-${section}`)).toBeNull();
  });

  it("keeps the legacy Help screen", async () => {
    renderLegacyScreen(ScreenName.HelpSettings, false);

    expect(await screen.findAllByTestId("navigation-header-back-button")).not.toHaveLength(0);
    expect(screen.queryByTestId("my-wallet-help-screen")).toBeNull();
  });
});
