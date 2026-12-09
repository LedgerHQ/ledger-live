import settingsTheme, {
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
  it("saves a light or dark theme under the legacy theme key", () => {
    const light = settingsTheme(settingsThemeInitialState, setTheme("light"));

    expect(composeSavedSettings(stateOf(light))).toMatchObject({ theme: "light" });
    expect(composeSavedSettings(stateOf())).toMatchObject({ theme: "dark" });
  });

  it("saves the system theme as null, as desktop always did", () => {
    const system = settingsTheme(settingsThemeInitialState, setTheme("system"));

    expect(composeSavedSettings(stateOf(system))).toMatchObject({ theme: null });
  });

  it("does not save the operating system theme", () => {
    expect(composeSavedSettings(stateOf())).not.toHaveProperty("osTheme");
  });

  it.each([
    ["light", "light"],
    ["dark", "dark"],
    [null, "system"],
  ] as const)("keeps the saved %j theme as %s after an update", (saved, expected) => {
    expect(restore({ theme: saved })).toEqual({ ...settingsThemeInitialState, theme: expected });
  });

  it("keeps the default theme when none is saved", () => {
    expect(restore({ counterValue: "USD" })).toEqual(settingsThemeInitialState);
  });

  it("leaves the theme out of the legacy settings", () => {
    expect(splitSavedSettings({ theme: "light", counterValue: "USD" }).legacy).toEqual({
      counterValue: "USD",
    });
  });

  it("saves again when only the theme changes", () => {
    const before = stateOf();
    const after = {
      ...before,
      settingsTheme: { ...before.settingsTheme, theme: "light" as const },
    };

    expect(savedSettingsChanged(before, after)).toBe(true);
    expect(savedSettingsChanged(before, { ...before })).toBe(false);
  });
});
