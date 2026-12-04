import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { track, trackPage } from "@shared/analytics";
import { act, render, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import { SettingsRoute } from "LLD/features/Settings";
import { setHasPassword } from "~/renderer/actions/application";
import { setDiscreetMode, setMevProtection } from "~/renderer/actions/settings";
import { db } from "~/renderer/bridge";
import { hasPasswordSelector } from "~/renderer/reducers/application";
import { isModalOpened } from "~/renderer/reducers/modals";
import {
  autoLockTimeoutSelector,
  discreetModeSelector,
  mevProtectionSelector,
} from "~/renderer/reducers/settings";

jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));

const PASSWORD_INPUT = "security-password-dialog-input";
const SECTION_IDS = ["general", "assetManagement", "security", "privacy", "about"];

function LocationProbe() {
  const { pathname } = useLocation();
  return <span data-testid="location">{pathname}</span>;
}

function renderSettings(initialRoute: string, isFlagEnabled: boolean) {
  return render(
    <>
      <Routes>
        <Route
          path="/settings/*"
          element={<SettingsRoute legacySettings={<span>Legacy settings</span>} />}
        />
      </Routes>
      <LocationProbe />
    </>,
    {
      initialRoute,
      initialState: withFlagOverrides({ newSettings: { enabled: isFlagEnabled } }),
    },
  );
}

function expectSelectedTab(selectedId: string) {
  for (const id of SECTION_IDS) {
    expect(screen.getByTestId(`settings-tab-${id}`)).toHaveAttribute(
      "aria-checked",
      String(id === selectedId),
    );
  }
}

describe("SettingsRoute", () => {
  it("keeps the legacy Settings when the flag is off", () => {
    renderSettings("/settings", false);

    expect(screen.getByText("Legacy settings")).toBeVisible();
    expect(screen.queryByTestId("settings-page")).not.toBeInTheDocument();
  });

  it("opens the Settings page on General when the flag is on", () => {
    renderSettings("/settings", true);

    expect(screen.getByTestId("settings-page")).toBeVisible();
    expect(screen.queryByText("Legacy settings")).not.toBeInTheDocument();
    for (const id of SECTION_IDS) {
      expect(screen.getByTestId(`settings-tab-${id}`)).toBeVisible();
    }
    expectSelectedTab("general");
  });

  it("selects the section given in the address", () => {
    renderSettings("/settings/security", true);

    expect(screen.getByTestId("location")).toHaveTextContent("/settings/security");
    expectSelectedTab("security");
  });

  it("selects General for an unknown section", () => {
    renderSettings("/settings/unknown", true);

    expectSelectedTab("general");
  });

  it("changes the address and the selected tab when the user picks another section", async () => {
    const { user } = renderSettings("/settings", true);

    await user.click(screen.getByTestId("settings-tab-privacy"));

    expect(screen.getByTestId("location")).toHaveTextContent("/settings/privacy");
    expectSelectedTab("privacy");
  });

  it.each(["/settings/experimental", "/settings/developer/info-state-qa"])(
    "keeps the legacy Settings for %s, not in the Settings page yet",
    route => {
      renderSettings(route, true);

      expect(screen.getByText("Legacy settings")).toBeVisible();
    },
  );
});

describe("SettingsRoute, legacy addresses", () => {
  it.each([
    ["/settings/display", "general", "/settings/general"],
    ["/settings/accounts", "assetManagement", "/settings/assetManagement"],
  ])("opens %s on its new section and replaces the address", (route, section, newRoute) => {
    renderSettings(route, true);

    expectSelectedTab(section);
    expect(screen.getByTestId("location")).toHaveTextContent(newRoute);
  });

  it("shows the Asset management content for the accounts address", () => {
    renderSettings("/settings/accounts", true);

    expect(screen.getByTestId("settings-asset-management")).toBeVisible();
  });

  it("keeps the legacy Settings on the accounts address when the flag is off", () => {
    renderSettings("/settings/accounts", false);

    expect(screen.getByText("Legacy settings")).toBeVisible();
    expect(screen.getByTestId("location")).toHaveTextContent("/settings/accounts");
  });
});

describe("SettingsRoute, Help page", () => {
  it("shows the Help page at /settings/help when the flag is on", () => {
    renderSettings("/settings/help", true);

    expect(screen.getByTestId("settings-help")).toBeVisible();
    expect(screen.getByText("Ledger support")).toBeVisible();
    expect(screen.getByText("Reset Ledger Wallet")).toBeVisible();
    expect(screen.queryByTestId("settings-page")).not.toBeInTheDocument();
    expect(screen.queryByText("Legacy settings")).not.toBeInTheDocument();
  });

  it("keeps the legacy Settings on the Help address when the flag is off", () => {
    renderSettings("/settings/help", false);

    expect(screen.getByText("Legacy settings")).toBeVisible();
    expect(screen.queryByTestId("settings-help")).not.toBeInTheDocument();
  });

  it("asks for a confirmation before clearing the cache", async () => {
    const { user } = renderSettings("/settings/help", true);

    await user.click(screen.getByTestId("settings-help-clearCache-button"));

    expect(screen.getByTestId("settings-help-confirm-button")).toBeVisible();
  });

  it("asks for a confirmation before resetting Ledger Wallet", async () => {
    const { user } = renderSettings("/settings/help", true);

    await user.click(screen.getByTestId("settings-help-resetApp-button"));

    expect(screen.getByTestId("settings-help-confirm-button")).toBeVisible();
    expect(screen.getByTestId("settings-help-cancel-button")).toBeVisible();
  });
});

const LEGACY_SECURITY_EVENTS = [
  "button_clicked",
  "PasswordEnabled",
  "PasswordDisabled",
  "mev_activated",
  "mev_disactivated",
];

describe("SettingsRoute, Security section", () => {
  beforeEach(() => {
    jest.mocked(track).mockClear();
    jest.mocked(trackPage).mockClear();
  });

  it("tracks the Security page", () => {
    renderSettings("/settings/security", true);

    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({ category: "Settings", name: "Security" }),
      expect.anything(),
    );
  });

  it("sends the tracking plan toggles, MEV protection mandatory", async () => {
    const { user } = renderSettings("/settings/security", true);

    await user.click(screen.getByTestId("setting-hideBalance-toggle"));
    await user.click(screen.getByTestId("setting-mevProtection-toggle"));
    await user.click(screen.getByTestId("setting-appLock-toggle"));

    const page = "Page Settings Security";
    expect(track).toHaveBeenCalledWith(
      "toggle_clicked",
      { toggle: "hide balance", enabled: true, page },
      { mandatory: false },
    );
    expect(track).toHaveBeenCalledWith(
      "toggle_clicked",
      { toggle: "app lock", enabled: true, page },
      { mandatory: false },
    );
    expect(track).toHaveBeenCalledWith(
      "toggle_clicked",
      { toggle: "mev protection", enabled: false, page },
      { mandatory: true },
    );
  });

  it("sends none of the legacy discreet mode, password and MEV events", async () => {
    const { user, store } = renderSettings("/settings/security", true);

    await user.click(screen.getByTestId("setting-hideBalance-toggle"));
    await user.click(screen.getByTestId("setting-mevProtection-toggle"));
    act(() => {
      store.dispatch(setHasPassword(true));
    });

    const events = jest.mocked(track).mock.calls.map(([event]) => event);
    expect(events.filter(event => LEGACY_SECURITY_EVENTS.includes(event))).toEqual([]);
    expect(track).not.toHaveBeenCalledWith(
      "toggle_clicked",
      expect.objectContaining({ toggle: "MEV" }),
      expect.anything(),
    );
  });

  it("shows hide balance, Password and MEV protection", () => {
    renderSettings("/settings/security", true);

    expect(screen.getByTestId("settings-security")).toBeVisible();
    expect(screen.getByText("Hide balance")).toBeVisible();
    expect(screen.getByText("Password")).toBeVisible();
    expect(screen.getByText("MEV protection")).toBeVisible();
    expect(screen.queryByText("Auto-lock")).not.toBeInTheDocument();
  });

  it("keeps the legacy Settings on the Security address when the flag is off", () => {
    renderSettings("/settings/security", false);

    expect(screen.getByText("Legacy settings")).toBeVisible();
    expect(screen.queryByTestId("settings-security")).not.toBeInTheDocument();
  });

  it("changes MEV protection in the app store, where the legacy screen reads it", async () => {
    const { user, store } = renderSettings("/settings/security", true);
    expect(mevProtectionSelector(store.getState())).toBe(true);

    await user.click(screen.getByTestId("setting-mevProtection-toggle"));

    expect(mevProtectionSelector(store.getState())).toBe(false);
  });

  it("changes hide balance in the app store, where the discreet mode reads it", async () => {
    const { user, store } = renderSettings("/settings/security", true);

    await user.click(screen.getByTestId("setting-hideBalance-toggle"));

    expect(discreetModeSelector(store.getState())).toBe(true);
  });

  it("shows a change made elsewhere in the app", () => {
    const { store } = renderSettings("/settings/security", true);

    act(() => {
      store.dispatch(setDiscreetMode(true));
      store.dispatch(setMevProtection(false));
    });

    expect(screen.getByTestId("setting-hideBalance-toggle")).toBeChecked();
    expect(screen.getByTestId("setting-mevProtection-toggle")).not.toBeChecked();
  });

  it("sets the password through the Enter and Confirm password dialogs", async () => {
    const { user, store } = renderSettings("/settings/security", true);

    await user.click(screen.getByTestId("setting-appLock-toggle"));

    expect(screen.getByRole("dialog", { name: "Enter password" })).toHaveAccessibleDescription(
      "Data on your phone will be encrypted. If you lose this password, you'll need to restore your wallet.",
    );
    expect(isModalOpened(store.getState(), "MODAL_PASSWORD")).toBe(false);

    await user.type(screen.getByTestId(PASSWORD_INPUT), "secret");
    expect(screen.getByTestId(PASSWORD_INPUT)).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByTestId(PASSWORD_INPUT)).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByRole("dialog", { name: "Confirm password" })).toBeVisible();
    expect(screen.getByTestId(PASSWORD_INPUT)).toHaveAttribute("type", "password");
    await user.type(screen.getByTestId(PASSWORD_INPUT), "other");
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(screen.getByText("Passwords don't match")).toBeVisible();
    expect(db.setEncryptionKey).not.toHaveBeenCalled();
    expect(hasPasswordSelector(store.getState())).toBe(false);

    await user.clear(screen.getByTestId(PASSWORD_INPUT));
    await user.type(screen.getByTestId(PASSWORD_INPUT), "secret");
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    await waitFor(() => expect(hasPasswordSelector(store.getState())).toBe(true));
    expect(jest.mocked(db.setEncryptionKey).mock.calls).toEqual([["secret", undefined]]);
    await waitFor(() =>
      expect(screen.queryByTestId("security-password-dialog")).not.toBeInTheDocument(),
    );
  });

  it("shows Auto-lock and Change password once a password is set", () => {
    const { store } = renderSettings("/settings/security", true);

    act(() => {
      store.dispatch(setHasPassword(true));
    });

    expect(screen.getByText("Auto-lock")).toBeVisible();
    expect(screen.getByRole("button", { name: "Change" })).toBeVisible();
    expect(autoLockTimeoutSelector(store.getState())).toBe(10);
  });

  it("changes the password through the dialogs, after a wrong current one", async () => {
    const { user, store } = renderSettings("/settings/security", true);
    act(() => {
      store.dispatch(setHasPassword(true));
    });
    jest.mocked(db.isEncryptionKeyCorrect).mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    await user.click(screen.getByRole("button", { name: "Change" }));

    expect(screen.getByRole("dialog", { name: "Change password" })).toHaveAccessibleDescription(
      "Enter your current password.",
    );
    expect(isModalOpened(store.getState(), "MODAL_PASSWORD")).toBe(false);

    await user.type(screen.getByTestId(PASSWORD_INPUT), "wrong");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Incorrect password")).toBeVisible();

    await user.clear(screen.getByTestId(PASSWORD_INPUT));
    await user.type(screen.getByTestId(PASSWORD_INPUT), "old");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("dialog", { name: "Enter password" })).toBeVisible();

    await user.type(screen.getByTestId(PASSWORD_INPUT), "new");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.type(await screen.findByTestId(PASSWORD_INPUT), "new");
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    await waitFor(() =>
      expect(jest.mocked(db.setEncryptionKey).mock.calls).toEqual([["new", "old"]]),
    );
    expect(hasPasswordSelector(store.getState())).toBe(true);
    await waitFor(() =>
      expect(screen.queryByTestId("security-password-dialog")).not.toBeInTheDocument(),
    );
  });

  it("removes the password through the Deactivate password dialog, after a wrong one", async () => {
    const { user, store } = renderSettings("/settings/security", true);
    act(() => {
      store.dispatch(setHasPassword(true));
    });
    jest.mocked(db.isEncryptionKeyCorrect).mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    await user.click(screen.getByTestId("setting-appLock-toggle"));

    expect(screen.getByRole("dialog", { name: "Deactivate password" })).toHaveAccessibleDescription(
      "Enter your password to deactivate it.",
    );
    expect(isModalOpened(store.getState(), "MODAL_DISABLE_PASSWORD")).toBe(false);

    await user.type(screen.getByTestId(PASSWORD_INPUT), "wrong");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Incorrect password")).toBeVisible();
    expect(db.removeEncryptionKey).not.toHaveBeenCalled();
    expect(hasPasswordSelector(store.getState())).toBe(true);

    await user.clear(screen.getByTestId(PASSWORD_INPUT));
    await user.type(screen.getByTestId(PASSWORD_INPUT), "secret");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(hasPasswordSelector(store.getState())).toBe(false));
    expect(jest.mocked(db.removeEncryptionKey).mock.calls).toEqual([["secret"]]);
  });
});
