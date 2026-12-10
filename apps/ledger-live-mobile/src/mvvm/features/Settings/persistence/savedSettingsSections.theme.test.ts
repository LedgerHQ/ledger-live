import settingsTheme, {
  setOsTheme,
  setTheme,
  settingsThemeInitialState,
} from "@features/platform-settings-theme";
import { savedSectionsState } from "./savedSectionsState";
import {
  composeSavedSettings,
  savedSettingsChanged,
  splitSavedSettings,
} from "./savedSettingsSections";

const stateOf = (theme = settingsThemeInitialState) => savedSectionsState({ settingsTheme: theme });

const restore = (saved: Record<string, unknown>) =>
  splitSavedSettings(saved).sectionActions.reduce(settingsTheme, settingsThemeInitialState);

describe("theme section of the saved settings", () => {
  const nonDefault = [setTheme("system"), setOsTheme("light")].reduce(
    settingsTheme,
    settingsThemeInitialState,
  );

  it("saves the theme and the operating system theme under their legacy keys", () => {
    expect(composeSavedSettings(stateOf(nonDefault))).toMatchObject({
      theme: "system",
      osTheme: "light",
    });
  });

  it("saves the system theme as system, not null", () => {
    expect(composeSavedSettings(stateOf(nonDefault)).theme).toBe("system");
  });

  it("keeps both values after an update", () => {
    expect(restore({ theme: "system", osTheme: "light" })).toEqual({
      theme: "system",
      osTheme: "light",
    });
  });

  it("keeps the defaults for a user who never chose", () => {
    expect(restore({ dateFormat: "default" })).toEqual(settingsThemeInitialState);
  });

  it("leaves neither value in the legacy settings", () => {
    expect(
      splitSavedSettings({ theme: "light", osTheme: "dark", dateFormat: "default" }).legacy,
    ).toEqual({
      dateFormat: "default",
    });
  });

  it("ignores a saved value of the wrong type", () => {
    expect(restore({ theme: "blue", osTheme: "unspecified" })).toEqual(settingsThemeInitialState);
  });

  it("saves again when only the theme changes", () => {
    const before = stateOf();
    const after = {
      ...before,
      settingsTheme: { ...before.settingsTheme, osTheme: "dark" as const },
    };

    expect(savedSettingsChanged(before, after)).toBe(true);
    expect(savedSettingsChanged(before, { ...before })).toBe(false);
  });
});
