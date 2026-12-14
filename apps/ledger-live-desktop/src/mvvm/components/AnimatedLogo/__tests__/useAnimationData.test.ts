import { settingsThemeInitialState } from "@features/platform-settings-theme";
import { renderHook } from "tests/testSetup";
import { useAnimationData } from "../useAnimationData";

jest.mock("../dark/collapse.json", () => ({ dark: "collapse" }));
jest.mock("../dark/expand.json", () => ({ dark: "expand" }));
jest.mock("../light/collapse.json", () => ({ light: "collapse" }));
jest.mock("../light/expand.json", () => ({ light: "expand" }));

describe("useAnimationData", () => {
  it("should return dark animations when theme is dark", () => {
    const { result } = renderHook(() => useAnimationData(), {
      initialState: {
        settings: {},
        settingsTheme: { ...settingsThemeInitialState, theme: "dark" as const },
      },
    });

    expect(result.current).toEqual({
      collapse: { dark: "collapse" },
      expand: { dark: "expand" },
      themeKey: "dark",
    });
  });

  it("should return light animations when theme is light", () => {
    const { result } = renderHook(() => useAnimationData(), {
      initialState: {
        settings: {},
        settingsTheme: { ...settingsThemeInitialState, theme: "light" as const },
      },
    });

    expect(result.current).toEqual({
      collapse: { light: "collapse" },
      expand: { light: "expand" },
      themeKey: "light",
    });
  });

  it("should follow OS theme when theme is not set (system mode)", () => {
    const { result } = renderHook(() => useAnimationData(), {
      initialState: {
        settings: {},
        settingsTheme: { ...settingsThemeInitialState, theme: "system" as const },
      },
    });

    // JSDOM matchMedia defaults to prefers-color-scheme: light
    expect(result.current.themeKey).toBe("light");
  });
});
