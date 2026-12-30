import { settingsLanguageInitialState } from "@features/platform-settings-language";
import { act, renderHook } from "tests/testSetup";
import i18n from "~/renderer/i18n/init";
import { useEnforceSupportedLanguage } from "./useEnforceSupportedLanguage";
import { setLanguage } from "../actions/settings";
import { languageSelector } from "../reducers/settings";
import type { Language } from "~/config/languages";

describe("useEnforceSupportedLanguage", () => {
  it("useEnforceSupportedLanguage should keep language to th", async () => {
    const { store } = renderHook(() => useEnforceSupportedLanguage(), {
      initialState: {
        settings: {},
        settingsLanguage: { ...settingsLanguageInitialState, language: "th" },
      },
    });

    expect(languageSelector(store.getState())).toEqual("th");
  });

  it("useEnforceSupportedLanguage should set language to en if the persisted language is no longer supported", async () => {
    const { store } = renderHook(() => useEnforceSupportedLanguage(), {
      initialState: {
        settings: {},
        settingsLanguage: {
          ...settingsLanguageInitialState,
          language: "ar" as unknown as Language,
        },
      },
    });

    expect(languageSelector(store.getState())).toEqual("en");
  });

  it("GIVEN an app in English, WHEN the stored language changes to French, THEN it should translate the screen to French", async () => {
    // GIVEN
    const { store } = renderHook(() => useEnforceSupportedLanguage(), {
      initialState: {
        settings: {},
        settingsLanguage: { ...settingsLanguageInitialState, language: "en" },
      },
    });
    expect(i18n.language).toBe("en");

    // WHEN
    act(() => {
      store.dispatch(setLanguage("fr"));
    });

    // THEN
    expect(i18n.language).toBe("fr");
  });
});
