import { restoreDebugSettings } from "../../actions/debugSettings";
import { setLanguage, setLocale } from "@features/platform-settings-language";
import rootReducer from "..";

jest.mock("~/helpers/systemLocale", () => ({
  ...jest.requireActual("~/helpers/systemLocale"),
  getAppLocale: () => "fr-FR",
}));

describe("the language settings of a first launch", () => {
  const firstLaunch = () => rootReducer(undefined, { type: "@@INIT" }).settingsLanguage;

  it("start with the language and the locale of the system, as before the move", () => {
    expect(firstLaunch()).toEqual({
      language: "fr",
      locale: "fr-FR",
      region: null,
      languageIsSetByUser: false,
    });
  });

  it("go back to the system language and locale when all the settings are restored", () => {
    let state = rootReducer(undefined, { type: "@@INIT" });
    state = rootReducer(state, setLanguage("de"));
    state = rootReducer(state, setLocale("de-DE"));
    expect(state.settingsLanguage).toMatchObject({ language: "de", locale: "de-DE" });

    state = rootReducer(state, restoreDebugSettings());

    expect(state.settingsLanguage).toEqual({
      language: "fr",
      locale: "fr-FR",
      region: null,
      languageIsSetByUser: false,
    });
  });
});
