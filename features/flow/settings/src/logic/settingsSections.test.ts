import {
  SETTINGS_SECTIONS,
  isSettingsSectionAvailable,
  resolveSettingsSection,
} from "./settingsSections";

describe("resolveSettingsSection", () => {
  it.each(SETTINGS_SECTIONS)("keeps the known section %s", section => {
    expect(resolveSettingsSection(section)).toBe(section);
  });

  it.each(["developer", "debug"] as const)(
    "keeps the %s section, which is only available in developer mode",
    section => {
      expect(resolveSettingsSection(section)).toBe(section);
    },
  );

  it.each(["developer", "debug"] as const)("makes %s available in developer mode only", section => {
    expect(isSettingsSectionAvailable(section, false)).toBe(false);
    expect(isSettingsSectionAvailable(section, true)).toBe(true);
  });

  it("keeps every other section available to everyone", () => {
    expect(isSettingsSectionAvailable("general", false)).toBe(true);
  });

  it("lists Developer before Debug", () => {
    expect(SETTINGS_SECTIONS.indexOf("developer")).toBeLessThan(SETTINGS_SECTIONS.indexOf("debug"));
  });

  it.each([undefined, null, "", "display", "experimental", 42])(
    "falls back to general for %p",
    section => {
      expect(resolveSettingsSection(section)).toBe("general");
    },
  );
});
