import settingsLanguage, {
  setLanguage,
  setLocale,
  settingsLanguageInitialState,
} from "@features/platform-settings-language";
import { savedSectionsState } from "./savedSectionsState";
import {
  composeSavedSettings,
  savedSettingsChanged,
  splitSavedSettings,
} from "./savedSettingsSections";

const stateOf = (language = settingsLanguageInitialState) =>
  savedSectionsState({ settingsLanguage: language });

const restore = (saved: Record<string, unknown>) =>
  splitSavedSettings(saved).sectionActions.reduce(settingsLanguage, settingsLanguageInitialState);

describe("language section of the saved settings", () => {
  const picked = [setLanguage("fr"), setLocale("fr-BE")].reduce(
    settingsLanguage,
    settingsLanguageInitialState,
  );

  it("saves the language and the locale under their legacy keys", () => {
    expect(composeSavedSettings(stateOf(picked))).toMatchObject({
      language: "fr",
      locale: "fr-BE",
      region: null,
    });
  });

  it("saves nothing chosen as null, which the selectors read as the system choice", () => {
    expect(composeSavedSettings(stateOf())).toMatchObject({
      language: null,
      locale: null,
      region: null,
    });
  });

  it("does not save the flag that only mobile uses", () => {
    expect(composeSavedSettings(stateOf(picked))).not.toHaveProperty("languageIsSetByUser");
  });

  it("keeps the saved language, locale and region after an update", () => {
    expect(restore({ language: "fr", locale: "fr-BE", region: "BE" })).toEqual({
      ...settingsLanguageInitialState,
      language: "fr",
      locale: "fr-BE",
      region: "BE",
    });
  });

  it("keeps the values of a user who never chose, so the system default still applies", () => {
    expect(restore({ developerMode: true })).toEqual(settingsLanguageInitialState);
    expect(restore({ language: null, locale: null })).toEqual(settingsLanguageInitialState);
  });

  it("ignores a saved value of the wrong type", () => {
    expect(restore({ language: 3, locale: ["fr"] })).toEqual(settingsLanguageInitialState);
  });

  it("leaves the three values out of the legacy settings", () => {
    expect(
      splitSavedSettings({ language: "fr", locale: "fr-BE", region: "BE", developerMode: true })
        .legacy,
    ).toEqual({ developerMode: true });
  });

  it("saves again when only the language changes", () => {
    const before = stateOf();
    const after = {
      ...before,
      settingsLanguage: { ...before.settingsLanguage, language: "fr" },
    };

    expect(savedSettingsChanged(before, after)).toBe(true);
    expect(savedSettingsChanged(before, { ...before })).toBe(false);
  });
});
