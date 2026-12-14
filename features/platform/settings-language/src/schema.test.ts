import { mockSettingsLanguage } from "./schema.mock";
import { settingsLanguageSchema } from "./schema";

describe("settingsLanguageSchema", () => {
  it("accepts the language settings of a user who picked", () => {
    const settings = mockSettingsLanguage({
      language: "fr",
      locale: "fr-BE",
      region: "BE",
      languageIsSetByUser: true,
    });

    expect(settingsLanguageSchema.parse(settings)).toEqual(settings);
  });

  it("accepts the defaults of a user who never picked", () => {
    expect(settingsLanguageSchema.safeParse(mockSettingsLanguage()).success).toBe(true);
  });

  it.each(Object.keys(settingsLanguageSchema.shape))("rejects a missing %s", field => {
    const settings: Record<string, unknown> = { ...mockSettingsLanguage() };
    delete settings[field];

    expect(settingsLanguageSchema.safeParse(settings).success).toBe(false);
  });

  it.each([
    ["language", 3],
    ["locale", true],
    ["region", {}],
    ["languageIsSetByUser", "yes"],
  ])("rejects a %s of the wrong type", (field, value) => {
    expect(
      settingsLanguageSchema.safeParse({ ...mockSettingsLanguage(), [field]: value }).success,
    ).toBe(false);
  });
});
