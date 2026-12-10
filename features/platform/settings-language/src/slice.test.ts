import reducer, {
  restoreSettingsLanguage,
  selectLanguage,
  selectLanguageIsSetByUser,
  selectLocale,
  selectRegion,
  setLanguage,
  setLocale,
  settingsLanguageInitialState,
} from "./slice";
import { mockSettingsLanguageSliceState } from "./slice.mock";

describe("settingsLanguage slice", () => {
  it("starts empty, so the apps keep taking the default from the system", () => {
    expect(reducer(undefined, { type: "@@init" })).toEqual({
      language: null,
      locale: null,
      region: null,
      languageIsSetByUser: false,
    });
  });

  it("marks the language as picked by the user when it is set", () => {
    const state = reducer(undefined, setLanguage("fr"));

    expect(state).toEqual({
      ...settingsLanguageInitialState,
      language: "fr",
      languageIsSetByUser: true,
    });
  });

  it("sets the locale without marking the language as picked", () => {
    const state = reducer(undefined, setLocale("fr-BE"));

    expect(state).toEqual({ ...settingsLanguageInitialState, locale: "fr-BE" });
  });

  it("restores saved values and keeps the others, without marking the language as picked", () => {
    expect(
      reducer(undefined, restoreSettingsLanguage({ language: "de", locale: "de-DE" })),
    ).toEqual({
      ...settingsLanguageInitialState,
      language: "de",
      locale: "de-DE",
    });
  });

  it("reads each value through its selector", () => {
    const root = mockSettingsLanguageSliceState({
      language: "es",
      locale: "es-MX",
      region: "MX",
      languageIsSetByUser: true,
    });

    expect(selectLanguage(root)).toBe("es");
    expect(selectLocale(root)).toBe("es-MX");
    expect(selectRegion(root)).toBe("MX");
    expect(selectLanguageIsSetByUser(root)).toBe(true);
  });
});
