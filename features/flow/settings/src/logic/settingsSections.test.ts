import {
  SETTINGS_SECTIONS,
  isSettingsSectionAvailable,
  resolveSettingsSection,
} from "./settingsSections";

describe("resolveSettingsSection", () => {
  it.each(SETTINGS_SECTIONS)("keeps the known section %s", section => {
    expect(resolveSettingsSection(section)).toBe(section);
  });

  it("keeps the debug section, which is only available once the developer tools are unlocked", () => {
    expect(resolveSettingsSection("debug")).toBe("debug");
  });

  it("keeps debug for unlocked developer tools only, and every other section for everyone", () => {
    expect(isSettingsSectionAvailable("debug", false)).toBe(false);
    expect(isSettingsSectionAvailable("debug", true)).toBe(true);
    expect(isSettingsSectionAvailable("general", false)).toBe(true);
  });

  it.each([undefined, null, "", "display", "developer", 42])(
    "falls back to general for %p",
    section => {
      expect(resolveSettingsSection(section)).toBe("general");
    },
  );
});
