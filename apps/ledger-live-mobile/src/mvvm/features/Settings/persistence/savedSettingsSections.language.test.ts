import settingsLanguage, {
  setLanguage,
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
  const picked = settingsLanguage(settingsLanguageInitialState, setLanguage("fr"));

  it("saves the language, the locale and whether the user picked the language", () => {
    expect(composeSavedSettings(stateOf(picked))).toMatchObject({
      language: "fr",
      locale: null,
      languageIsSetByUser: true,
    });
  });

  it("saves nothing chosen as null and the language as not picked by the user", () => {
    expect(composeSavedSettings(stateOf())).toMatchObject({
      language: null,
      locale: null,
      languageIsSetByUser: false,
    });
  });

  it("does not save the deprecated region that only desktop reads", () => {
    expect(composeSavedSettings(stateOf(picked))).not.toHaveProperty("region");
  });

  it("keeps the saved values after an update, with the language still picked by the user", () => {
    expect(restore({ language: "fr", locale: "fr-FR", languageIsSetByUser: true })).toEqual({
      ...settingsLanguageInitialState,
      language: "fr",
      locale: "fr-FR",
      languageIsSetByUser: true,
    });
  });

  it("does not mark the language as picked by the user when it is restored", () => {
    expect(restore({ language: "fr" }).languageIsSetByUser).toBe(false);
  });

  it("keeps the values of a user who never chose, so the system default still applies", () => {
    expect(restore({ dateFormat: "default" })).toEqual(settingsLanguageInitialState);
  });

  it("ignores a saved value of the wrong type", () => {
    expect(restore({ language: 3, languageIsSetByUser: "yes" })).toEqual(
      settingsLanguageInitialState,
    );
  });

  it("leaves the three values out of the legacy settings", () => {
    expect(
      splitSavedSettings({
        language: "fr",
        locale: "fr-FR",
        languageIsSetByUser: true,
        dateFormat: "default",
      }).legacy,
    ).toEqual({ dateFormat: "default" });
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
