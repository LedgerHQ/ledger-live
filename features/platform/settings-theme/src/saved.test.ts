import {
  savedThemeToTheme,
  settingsThemeFromSaved,
  settingsThemeSavedKeys,
  settingsThemeToSaved,
  themeToSavedTheme,
} from "./saved";
import { mockSettingsTheme } from "./schema.mock";

describe("saved theme settings", () => {
  it("lists the saved keys of each app", () => {
    expect(settingsThemeSavedKeys("desktop")).toEqual(["theme"]);
    expect(settingsThemeSavedKeys("mobile")).toEqual(["theme", "osTheme"]);
  });

  describe("on desktop", () => {
    it.each([
      ["light", "light"],
      ["dark", "dark"],
      [null, "system"],
      ["system", "system"],
      ["anything else", "system"],
    ])("reads the saved %j as the %s theme", (saved, expected) => {
      expect(savedThemeToTheme(saved, "desktop")).toBe(expected);
    });

    it("reads nothing from a missing theme, so the default stays", () => {
      expect(savedThemeToTheme(undefined, "desktop")).toBeUndefined();
      expect(settingsThemeFromSaved({}, "desktop")).toEqual({});
    });

    it("saves the system theme as null, as before", () => {
      expect(settingsThemeToSaved(mockSettingsTheme({ theme: "system" }), "desktop")).toEqual({
        theme: null,
      });
      expect(themeToSavedTheme("system", "desktop")).toBeNull();
    });

    it("saves light and dark as they are, and no operating system theme", () => {
      expect(
        settingsThemeToSaved(mockSettingsTheme({ theme: "light", osTheme: "dark" }), "desktop"),
      ).toEqual({
        theme: "light",
      });
    });

    it.each(["system", "light", "dark"] as const)("restores the %s theme it saved", theme => {
      const saved = settingsThemeToSaved(mockSettingsTheme({ theme }), "desktop");

      expect(settingsThemeFromSaved(saved, "desktop")).toEqual({ theme });
    });
  });

  describe("on mobile", () => {
    it.each(["system", "light", "dark"])("reads the saved %s theme", theme => {
      expect(savedThemeToTheme(theme, "mobile")).toBe(theme);
    });

    it.each([null, "blue", 3])("ignores the saved %j", value => {
      expect(savedThemeToTheme(value, "mobile")).toBeUndefined();
    });

    it("saves the theme and the operating system theme as they are", () => {
      expect(
        settingsThemeToSaved(mockSettingsTheme({ theme: "system", osTheme: "light" }), "mobile"),
      ).toEqual({
        theme: "system",
        osTheme: "light",
      });
    });

    it("restores what it saved", () => {
      const state = mockSettingsTheme({ theme: "system", osTheme: "dark" });

      expect(settingsThemeFromSaved(settingsThemeToSaved(state, "mobile"), "mobile")).toEqual(
        state,
      );
    });

    it("ignores an operating system theme that is not light, dark or null", () => {
      expect(settingsThemeFromSaved({ theme: "light", osTheme: "other" }, "mobile")).toEqual({
        theme: "light",
      });
    });
  });
});
