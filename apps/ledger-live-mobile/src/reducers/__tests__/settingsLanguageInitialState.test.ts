import { setLanguage } from "@features/platform-settings-language";
import { getDefaultLanguageLocale, getDefaultLocale } from "~/languages";
import rootReducer from "..";

describe("the language settings of a first launch", () => {
  it("start with the language and the locale of the system, as before the move", () => {
    const { settingsLanguage } = rootReducer(undefined, { type: "@@INIT" });

    expect(settingsLanguage).toEqual({
      language: getDefaultLanguageLocale(),
      locale: getDefaultLocale(),
      region: null,
      languageIsSetByUser: false,
    });
    expect(settingsLanguage.language).toBeTruthy();
    expect(settingsLanguage.locale).toBeTruthy();
  });

  it("keep the system locale when the user picks a language", () => {
    const state = rootReducer(rootReducer(undefined, { type: "@@INIT" }), setLanguage("fr"));

    expect(state.settingsLanguage).toMatchObject({
      language: "fr",
      locale: getDefaultLocale(),
      languageIsSetByUser: true,
    });
  });
});
