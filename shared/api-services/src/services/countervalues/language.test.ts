import { CVS_LANGUAGES } from "./constants";
import { toCvsLanguage } from "./language";

describe("toCvsLanguage", () => {
  it.each(CVS_LANGUAGES)("keeps the supported language %s", language => {
    expect(toCvsLanguage(language)).toBe(language);
  });

  it.each(["pt", "pt-BR"])("maps the Brazilian Portuguese code %s to pt-br", language => {
    expect(toCvsLanguage(language)).toBe("pt-br");
  });

  it.each([
    ["en-US", "en"],
    ["zh-CN", "zh"],
  ])("drops the region of %s", (language, expected) => {
    expect(toCvsLanguage(language)).toBe(expected);
  });

  it.each(["ar", "th", "xx", ""])("falls back to English for %j", language => {
    expect(toCvsLanguage(language)).toBe("en");
  });
});
