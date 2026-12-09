import reducer, {
  restoreSettingsTheme,
  selectOsTheme,
  selectTheme,
  setOsTheme,
  setTheme,
  settingsThemeInitialState,
} from "./slice";
import { mockSettingsThemeSliceState } from "./slice.mock";

describe("settingsTheme slice", () => {
  it("starts with the dark theme and no known operating system theme, as both apps do", () => {
    expect(reducer(undefined, { type: "@@init" })).toEqual({ theme: "dark", osTheme: null });
  });

  it("changes the theme and the operating system theme on their own", () => {
    let state = reducer(undefined, setTheme("system"));
    state = reducer(state, setOsTheme("light"));

    expect(state).toEqual({ theme: "system", osTheme: "light" });
    expect(reducer(state, setOsTheme(null)).osTheme).toBeNull();
  });

  it("restores saved values and keeps the others", () => {
    expect(reducer(undefined, restoreSettingsTheme({ theme: "light" }))).toEqual({
      ...settingsThemeInitialState,
      theme: "light",
    });
  });

  it("reads each value through its selector", () => {
    const root = mockSettingsThemeSliceState({ theme: "system", osTheme: "light" });

    expect(selectTheme(root)).toBe("system");
    expect(selectOsTheme(root)).toBe("light");
  });
});
