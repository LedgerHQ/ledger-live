import React from "react";
import { Route, Routes } from "react-router";
import { track, trackPage } from "@shared/analytics";
import { render, screen, within, withFlagOverrides } from "tests/testSetup";
import { SettingsRoute } from "LLD/features/Settings";
import { walletSyncDrawerVisibilitySelector } from "~/renderer/reducers/walletSync";

function renderGeneral() {
  return render(
    <Routes>
      <Route
        path="/settings/*"
        element={<SettingsRoute legacySettings={<span>Legacy settings</span>} />}
      />
    </Routes>,
    {
      initialRoute: "/settings/general",
      initialState: withFlagOverrides({ newSettings: { enabled: true } }),
    },
  );
}

const settingsPageNames = () =>
  jest
    .mocked(trackPage)
    .mock.calls.map(([page]) => page)
    .filter(page => page.category === "Settings")
    .map(page => page.name);

beforeEach(() => {
  jest.mocked(track).mockClear();
  jest.mocked(trackPage).mockClear();
});

describe("Settings General", () => {
  it("sends the General page view, then the page view of the next tab", async () => {
    const { user } = renderGeneral();

    await user.click(screen.getByTestId("settings-tab-about"));

    expect(settingsPageNames()).toEqual(["General", "About"]);
  });

  it("shows the five General rows", () => {
    renderGeneral();

    for (const row of ["ledgerSync", "theme", "language", "region", "currency"]) {
      expect(screen.getByTestId(`settings-general-${row}`)).toBeVisible();
    }
  });

  it("opens the Ledger Sync drawer, and sends button_clicked", async () => {
    const { user, store } = renderGeneral();

    await user.click(within(screen.getByTestId("settings-general-ledgerSync")).getByRole("button"));

    expect(walletSyncDrawerVisibilitySelector(store.getState())).toBe(true);
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "ledger sync",
      page: "Page Settings General",
    });
  });

  it("stores the region picked in the region dialog, and sends setting_changed", async () => {
    const { user, store } = renderGeneral();

    await user.click(screen.getByRole("button", { name: /^Region, / }));
    const picker = screen.getByTestId("settings-general-region-picker");
    await user.type(within(picker).getByPlaceholderText("Search"), "France");
    await user.click(within(picker).getByTestId("settings-general-region-fr-FR"));

    expect(store.getState().settings.locale).toBe("fr-FR");
    expect(track).toHaveBeenCalledWith(
      "setting_changed",
      expect.objectContaining({ setting: "region", value: "fr-FR", page: "Page Settings General" }),
    );
  });

  it("stores the theme picked in the theme select, and sends setting_changed", async () => {
    const { user, store } = renderGeneral();

    await user.click(screen.getByRole("combobox", { name: "Theme" }));
    await screen.findByRole("option", { name: "Light" });
    await user.keyboard("{ArrowUp}{Enter}");

    expect(store.getState().settings.theme).toBe("light");
    expect(track).toHaveBeenCalledWith(
      "setting_changed",
      expect.objectContaining({
        setting: "theme",
        value: "light",
        previousValue: "dark",
        page: "Page Settings General",
      }),
    );
  });
});
