import { settingsPrivacyInitialState } from "@features/platform-settings-privacy";
import settingsSecurity, {
  settingsSecurityInitialState,
  setAutoLockTimeout,
  setHideBalance,
  setMevProtection,
} from "@domain/entity-settings-security";
import { savedSectionsState } from "./savedSectionsState";
import { composeSavedSettings, splitSavedSettings } from "./savedSettingsSections";

const stateOf = (security = settingsSecurityInitialState) =>
  savedSectionsState({ settingsSecurity: security });

describe("security section of the saved settings", () => {
  it("saves the security values next to the legacy settings under their legacy keys", () => {
    const security = [setHideBalance(true), setMevProtection(false), setAutoLockTimeout(5)].reduce(
      settingsSecurity,
      settingsSecurityInitialState,
    );

    const saved = composeSavedSettings(stateOf(security));

    expect(saved).toMatchObject({ theme: "dark", discreetMode: true, mevProtection: false });
    expect(Object.keys(saved)).toEqual(
      expect.arrayContaining(["theme", "discreetMode", "mevProtection", "autoLockTimeout"]),
    );
  });

  it("keeps the saved values after an update", () => {
    const saved = { theme: "dark", discreetMode: true, mevProtection: false, autoLockTimeout: 5 };

    const { legacy, sectionActions } = splitSavedSettings(saved);
    const restored = sectionActions.reduce(settingsSecurity, settingsSecurityInitialState);

    expect(legacy).toEqual({ theme: "dark" });
    expect(restored).toMatchObject({ hideBalance: true, mevProtection: false, autoLockTimeout: 5 });
  });

  it("keeps the defaults for what is not saved", () => {
    const { sectionActions } = splitSavedSettings({ theme: "dark" });

    expect(sectionActions.reduce(settingsSecurity, settingsSecurityInitialState)).toEqual(
      settingsSecurityInitialState,
    );
  });

  it("ignores a saved value of the wrong type", () => {
    const { sectionActions } = splitSavedSettings({ discreetMode: "yes", mevProtection: 3 });

    expect(sectionActions.reduce(settingsSecurity, settingsSecurityInitialState)).toEqual(
      settingsSecurityInitialState,
    );
  });
});
