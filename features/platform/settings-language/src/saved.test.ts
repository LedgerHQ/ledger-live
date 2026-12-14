import {
  settingsLanguageFromSaved,
  settingsLanguageSavedKeys,
  settingsLanguageToSaved,
} from "./saved";
import { mockSettingsLanguage } from "./schema.mock";

describe("saved language settings", () => {
  it("lists the saved keys of each app", () => {
    expect(settingsLanguageSavedKeys("desktop")).toEqual(["language", "locale", "region"]);
    expect(settingsLanguageSavedKeys("mobile")).toEqual([
      "language",
      "locale",
      "languageIsSetByUser",
    ]);
  });

  it("saves the desktop values with the deprecated region and no picked flag", () => {
    const state = mockSettingsLanguage({
      language: "fr",
      locale: "fr-BE",
      region: "BE",
      languageIsSetByUser: true,
    });

    expect(settingsLanguageToSaved(state, "desktop")).toEqual({
      language: "fr",
      locale: "fr-BE",
      region: "BE",
    });
  });

  it("saves the mobile values with the picked flag and no region", () => {
    const state = mockSettingsLanguage({
      language: "fr",
      locale: "fr-FR",
      languageIsSetByUser: true,
    });

    expect(settingsLanguageToSaved(state, "mobile")).toEqual({
      language: "fr",
      locale: "fr-FR",
      languageIsSetByUser: true,
    });
  });

  it("saves nothing chosen as null, which both apps already read as the system choice", () => {
    expect(settingsLanguageToSaved(mockSettingsLanguage(), "desktop")).toEqual({
      language: null,
      locale: null,
      region: null,
    });
  });

  it.each(["desktop", "mobile"] as const)("restores what it saved on %s", platform => {
    const state = mockSettingsLanguage({
      language: "de",
      locale: "de-CH",
      region: platform === "desktop" ? "CH" : null,
      languageIsSetByUser: platform === "mobile",
    });

    expect(settingsLanguageFromSaved(settingsLanguageToSaved(state, platform), platform)).toEqual(
      platform === "desktop"
        ? { language: "de", locale: "de-CH", region: "CH" }
        : { language: "de", locale: "de-CH", languageIsSetByUser: true },
    );
  });

  it("reads a value saved by an old version that only had a region", () => {
    expect(settingsLanguageFromSaved({ language: "fr", region: "BE" }, "desktop")).toEqual({
      language: "fr",
      region: "BE",
    });
  });

  it("does not read the keys of the other app", () => {
    expect(settingsLanguageFromSaved({ languageIsSetByUser: true }, "desktop")).toEqual({});
    expect(settingsLanguageFromSaved({ region: "BE" }, "mobile")).toEqual({});
  });

  it("ignores a value of the wrong type", () => {
    expect(
      settingsLanguageFromSaved(
        { language: 3, locale: "en-US", languageIsSetByUser: "yes" },
        "mobile",
      ),
    ).toEqual({ locale: "en-US" });
  });

  it("restores nothing from an empty blob", () => {
    expect(settingsLanguageFromSaved({}, "desktop")).toEqual({});
  });
});
