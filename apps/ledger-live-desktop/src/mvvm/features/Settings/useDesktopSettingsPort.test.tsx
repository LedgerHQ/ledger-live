import { act, renderHook } from "tests/testSetup";
import { setHasPassword } from "~/renderer/actions/application";
import {
  saveSettings,
  setAutoLockTimeout,
  setDiscreetMode,
  setMevProtection,
} from "~/renderer/actions/settings";
import { db } from "~/renderer/bridge";
import { hasPasswordSelector } from "~/renderer/reducers/application";
import { isModalOpened } from "~/renderer/reducers/modals";
import {
  autoLockTimeoutSelector,
  crashReportingSelector,
  discreetModeSelector,
  filterTokenOperationsZeroAmountSelector,
  hideEmptyTokenAccountsSelector,
  mevProtectionSelector,
  shareAnalyticsSelector,
  sharePersonalizedRecommendationsSelector,
} from "~/renderer/reducers/settings";
import { walletSyncDrawerVisibilitySelector } from "~/renderer/reducers/walletSync";
import { restoreSettingsPrivacy } from "@features/platform-settings-privacy";
import { restoreSettingsLanguage } from "@features/platform-settings-language";
import { restoreSettingsTheme } from "@features/platform-settings-theme";
import { restoreSettingsCurrency } from "@features/platform-settings-currency";
import {
  restoreSettingsAssetManagement,
  type SettingsAssetManagementState,
} from "@domain/entity-settings-asset-management";
import {
  restoreSettingsSecurity,
  type SettingsSecurityState,
} from "@domain/entity-settings-security";
import { useDesktopSettingsPort } from "./useDesktopSettingsPort";

function renderPort(
  settings: Parameters<typeof saveSettings>[0] = {},
  security: Partial<SettingsSecurityState> = {},
  assetManagement: Partial<SettingsAssetManagementState> = {},
  privacy: Parameters<typeof restoreSettingsPrivacy>[0] = {},
  settingsTheme: Parameters<typeof restoreSettingsTheme>[0] = {},
  settingsLanguage: Parameters<typeof restoreSettingsLanguage>[0] = {},
  settingsCurrency: Parameters<typeof restoreSettingsCurrency>[0] = {},
) {
  const hook = renderHook(() => useDesktopSettingsPort());
  act(() => {
    hook.store.dispatch(saveSettings(settings));
    hook.store.dispatch(restoreSettingsSecurity(security));
    hook.store.dispatch(restoreSettingsAssetManagement(assetManagement));
    hook.store.dispatch(restoreSettingsPrivacy(privacy));
    hook.store.dispatch(restoreSettingsTheme(settingsTheme));
    hook.store.dispatch(restoreSettingsLanguage(settingsLanguage));
    hook.store.dispatch(restoreSettingsCurrency(settingsCurrency));
  });
  return hook;
}

describe("useDesktopSettingsPort", () => {
  it("reads the theme from the legacy store", () => {
    const { result } = renderPort({}, {}, {}, {}, { theme: "dark" });

    expect(result.current.values.theme).toBe("dark");
  });

  it("reads the system theme when none is stored", () => {
    const { result } = renderPort({}, {}, {}, {}, { theme: "system" });

    expect(result.current.values.theme).toBe("system");
  });

  it("stores a theme change, and the system theme as system", () => {
    const { result, store } = renderPort();

    act(() => {
      result.current.setValue({ key: "theme", value: "light" });
    });
    expect(store.getState().settingsTheme.theme).toBe("light");

    act(() => {
      result.current.setValue({ key: "theme", value: "system" });
    });
    expect(store.getState().settingsTheme.theme).toBe("system");
  });

  it("re-reads the value after the store changes", () => {
    const { result, store } = renderPort({}, {}, {}, {}, { theme: "light" });

    act(() => {
      store.dispatch(restoreSettingsTheme({ theme: "dark" }));
    });

    expect(result.current.values.theme).toBe("dark");
  });

  it("reads the language, region and currency from the legacy store", () => {
    const { result } = renderPort(
      {},
      {},
      {},
      {},
      {},
      { language: "fr", locale: "fr-FR" },
      { counterValue: "EUR" },
    );

    expect(result.current.values).toMatchObject({
      language: "fr",
      region: "fr-FR",
      currency: "EUR",
    });
  });

  it("stores a language change and ignores an unsupported language", () => {
    const { result, store } = renderPort({}, {}, {}, {}, {}, { language: "en" });

    act(() => {
      result.current.setValue({ key: "language", value: "fr" });
    });
    expect(store.getState().settingsLanguage.language).toBe("fr");

    act(() => {
      result.current.setValue({ key: "language", value: "xx" });
    });
    expect(store.getState().settingsLanguage.language).toBe("fr");
  });

  it("stores a region change and replaces a sanctioned region by en-US", () => {
    const { result, store } = renderPort();

    act(() => {
      result.current.setValue({ key: "region", value: "fr-FR" });
    });
    expect(store.getState().settingsLanguage.locale).toBe("fr-FR");

    act(() => {
      result.current.setValue({ key: "region", value: "ru-RU" });
    });
    expect(store.getState().settingsLanguage.locale).toBe("en-US");
  });

  it("stores a currency change by the countervalue id, and ignores an unknown one", () => {
    const { result, store } = renderPort({}, {}, {}, {}, {}, {}, { counterValue: "USD" });

    act(() => {
      result.current.setValue({ key: "currency", value: "BTC" });
    });
    expect(store.getState().settingsCurrency.counterValue).toBe("bitcoin");

    act(() => {
      result.current.setValue({ key: "currency", value: "NOPE" });
    });
    expect(store.getState().settingsCurrency.counterValue).toBe("bitcoin");
  });

  it("offers the supported countervalues as currencies", () => {
    const { result } = renderPort();

    expect(result.current.currencies).toContainEqual({
      value: "BTC",
      label: "Bitcoin",
      description: "BTC",
    });
  });

  it("offers every supported language", () => {
    const { result } = renderPort();

    expect(result.current.languages).toContainEqual({
      value: "fr",
      label: "Français",
    });
  });

  it("opens the Ledger Sync drawer when Ledger Sync is not active", () => {
    const { result, store } = renderPort();

    expect(result.current.ledgerSync.isActive).toBe(false);
    act(() => {
      result.current.ledgerSync.open();
    });

    expect(walletSyncDrawerVisibilitySelector(store.getState())).toBe(true);
  });
});

describe("useDesktopSettingsPort, Security section", () => {
  it("reads the Security values from the legacy store", () => {
    const { result } = renderPort(
      {},
      { hideBalance: true, mevProtection: false, autoLockTimeout: 30 },
    );

    expect(result.current.values).toMatchObject({
      hideBalance: true,
      mevProtection: false,
      autoLockTimeout: 30,
      passwordSet: false,
      biometricKind: null,
      biometricsEnabled: false,
      biometricsRequirePassword: false,
    });
  });

  it("reads whether a password is set from the application state", () => {
    const { result, store } = renderPort();

    act(() => {
      store.dispatch(setHasPassword(true));
    });

    expect(result.current.values.passwordSet).toBe(true);
  });

  it("keeps the General values next to the Security ones", () => {
    const { result } = renderPort({}, { hideBalance: true }, {}, {}, { theme: "dark" });

    expect(result.current.values).toMatchObject({ theme: "dark", hideBalance: true });
  });

  it("stores a hide balance change as the legacy discreet mode", () => {
    const { result, store } = renderPort({}, { hideBalance: false });

    act(() => {
      result.current.setValue({ key: "hideBalance", value: true });
    });

    expect(discreetModeSelector(store.getState())).toBe(true);
  });

  it("stores a MEV protection change like the legacy toggle", () => {
    const { result, store } = renderPort({}, { mevProtection: true });

    act(() => {
      result.current.setValue({ key: "mevProtection", value: false });
    });

    expect(mevProtectionSelector(store.getState())).toBe(false);
  });

  it("stores an auto-lock timeout change", () => {
    const { result, store } = renderPort({}, { autoLockTimeout: 10 });

    act(() => {
      result.current.setValue({ key: "autoLockTimeout", value: -1 });
    });

    expect(autoLockTimeoutSelector(store.getState())).toBe(-1);
  });

  it("does not touch the theme when a Security setting changes", () => {
    const { result, store } = renderPort({}, {}, {}, {}, { theme: "dark" });

    act(() => {
      result.current.setValue({ key: "hideBalance", value: true });
    });

    expect(store.getState().settingsTheme.theme).toBe("dark");
  });

  it("shows a change made elsewhere in the app, as the legacy screens make it", () => {
    const { result, store } = renderPort({}, { hideBalance: false, mevProtection: true });

    act(() => {
      store.dispatch(setDiscreetMode(true));
      store.dispatch(setMevProtection(false));
      store.dispatch(setAutoLockTimeout(60));
    });

    expect(result.current.values).toMatchObject({
      hideBalance: true,
      mevProtection: false,
      autoLockTimeout: 60,
    });
  });

  it.each([
    ["set", "MODAL_PASSWORD"],
    ["change", "MODAL_PASSWORD"],
    ["remove", "MODAL_DISABLE_PASSWORD"],
  ] as const)("opens the legacy password modal for %s", (action, modal) => {
    const { result, store } = renderPort();

    act(() => {
      result.current.requestAppLock(action);
    });

    expect(isModalOpened(store.getState(), modal)).toBe(true);
  });

  it("sets the encryption key, then marks the password as set", async () => {
    const { result, store } = renderPort();

    await act(() => result.current.setPassword("secret"));

    expect(jest.mocked(db.setEncryptionKey).mock.calls).toEqual([["secret", undefined]]);
    expect(hasPasswordSelector(store.getState())).toBe(true);
  });

  it("leaves the password unset when the encryption key cannot be set", async () => {
    const { result, store } = renderPort();
    jest.mocked(db.setEncryptionKey).mockRejectedValueOnce(new Error("DBWrongPassword"));

    await act(async () => {
      await expect(result.current.setPassword("secret")).rejects.toThrow("DBWrongPassword");
    });

    expect(hasPasswordSelector(store.getState())).toBe(false);
  });

  it("keeps the password when the one typed is incorrect", async () => {
    const { result, store } = renderPort();
    act(() => {
      store.dispatch(setHasPassword(true));
    });
    jest.mocked(db.isEncryptionKeyCorrect).mockResolvedValueOnce(false);

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.removePassword("wrong");
    });

    expect(outcome).toBe("incorrectPassword");
    expect(jest.mocked(db.isEncryptionKeyCorrect).mock.calls).toEqual([["wrong"]]);
    expect(db.removeEncryptionKey).not.toHaveBeenCalled();
    expect(hasPasswordSelector(store.getState())).toBe(true);
  });

  it("removes the encryption key with the password typed, then marks the password as unset", async () => {
    const { result, store } = renderPort();
    act(() => {
      store.dispatch(setHasPassword(true));
    });
    jest.mocked(db.isEncryptionKeyCorrect).mockResolvedValueOnce(true);

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.removePassword("secret");
    });

    expect(outcome).toBe("removed");
    expect(jest.mocked(db.removeEncryptionKey).mock.calls).toEqual([["secret"]]);
    expect(hasPasswordSelector(store.getState())).toBe(false);
  });

  it("checks the password typed against the encryption key", async () => {
    const { result } = renderPort();
    jest.mocked(db.isEncryptionKeyCorrect).mockResolvedValueOnce(false);

    let isCorrect: boolean | undefined;
    await act(async () => {
      isCorrect = await result.current.isPasswordCorrect("wrong");
    });

    expect(isCorrect).toBe(false);
    expect(jest.mocked(db.isEncryptionKeyCorrect).mock.calls).toEqual([["wrong"]]);
  });

  it("replaces the encryption key with the new password, and keeps the password set", async () => {
    const { result, store } = renderPort();
    act(() => {
      store.dispatch(setHasPassword(true));
    });

    await act(() => result.current.changePassword("old", "new"));

    expect(jest.mocked(db.setEncryptionKey).mock.calls).toEqual([["new", "old"]]);
    expect(hasPasswordSelector(store.getState())).toBe(true);
  });
  it("reads the Asset management toggles from the legacy store", () => {
    const { result } = renderPort(
      {},
      {},
      { hideEmptyTokenAccounts: true, filterTokenOperationsZeroAmount: false },
    );

    expect(result.current.values).toMatchObject({
      hideEmptyTokenAccounts: true,
      filterTokenOperationsZeroAmount: false,
    });
  });

  it("stores each Asset management toggle and nothing else", () => {
    const { result, store } = renderPort(
      {},
      {},
      { hideEmptyTokenAccounts: false, filterTokenOperationsZeroAmount: false },
      {},
      { theme: "dark" },
    );

    act(() => {
      result.current.setValue({ key: "hideEmptyTokenAccounts", value: true });
    });
    act(() => {
      result.current.setValue({ key: "filterTokenOperationsZeroAmount", value: true });
    });

    expect(hideEmptyTokenAccountsSelector(store.getState())).toBe(true);
    expect(filterTokenOperationsZeroAmountSelector(store.getState())).toBe(true);
    expect(store.getState().settingsTheme.theme).toBe("dark");
  });
});

describe("useDesktopSettingsPort, Privacy section", () => {
  it("reads the Privacy values from the legacy store", () => {
    const { result } = renderPort(
      {},
      {},
      {},
      {
        bugReports: false,
        analytics: true,
        personalizedRecommendations: false,
      },
    );

    expect(result.current.values).toMatchObject({
      bugReports: false,
      analytics: true,
      personalizedRecommendations: false,
      separateAnalyticsConsents: false,
    });
  });

  it("stores each consent where the legacy General screen stores it", () => {
    const { result, store } = renderPort();

    act(() => {
      result.current.setValue({ key: "bugReports", value: false });
      result.current.setValue({ key: "analytics", value: true });
    });

    expect(crashReportingSelector(store.getState())).toBe(false);
    expect(shareAnalyticsSelector(store.getState())).toBe(true);
    expect(sharePersonalizedRecommendationsSelector(store.getState())).toBe(false);

    act(() => {
      result.current.setValue({ key: "personalizedRecommendations", value: true });
    });
    expect(sharePersonalizedRecommendationsSelector(store.getState())).toBe(true);
  });

  it("stores both consents from the shared Analytics toggle", () => {
    const { result, store } = renderPort(
      {},
      {},
      {},
      {
        analytics: true,
        personalizedRecommendations: true,
      },
    );

    act(() => {
      result.current.setValue({ key: "analyticsAndRecommendations", value: false });
    });

    expect(shareAnalyticsSelector(store.getState())).toBe(false);
    expect(sharePersonalizedRecommendationsSelector(store.getState())).toBe(false);
  });

  it("does not touch the Security settings when a consent changes", () => {
    const { result, store } = renderPort({}, { hideBalance: false });

    act(() => {
      result.current.setValue({ key: "bugReports", value: false });
    });

    expect(discreetModeSelector(store.getState())).toBe(false);
  });
});
