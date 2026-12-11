import { osThemeSchema, themeSchema } from "./schema";
import type { OsTheme, SettingsThemeState, Theme } from "./types";

export type SettingsThemePlatform = "desktop" | "mobile";

const SAVED_KEYS = {
  desktop: ["theme"],
  mobile: ["theme", "osTheme"],
} as const satisfies Record<SettingsThemePlatform, readonly string[]>;

export function settingsThemeSavedKeys(platform: SettingsThemePlatform): string[] {
  return [...SAVED_KEYS[platform]];
}

/**
 * Desktop saves the system theme as `null` and has always read any value other than `light` and
 * `dark` as the system theme. Mobile saves the theme as it is.
 */
export function savedThemeToTheme(
  value: unknown,
  platform: SettingsThemePlatform,
): Theme | undefined {
  if (platform === "desktop") {
    if (value === undefined) return undefined;
    return value === "light" || value === "dark" ? value : "system";
  }
  const parsed = themeSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export function themeToSavedTheme(theme: Theme, platform: SettingsThemePlatform): Theme | null {
  return platform === "desktop" && theme === "system" ? null : theme;
}

export function settingsThemeToSaved(
  state: SettingsThemeState,
  platform: SettingsThemePlatform,
): Record<string, unknown> {
  const theme = themeToSavedTheme(state.theme, platform);
  return platform === "desktop" ? { theme } : { theme, osTheme: state.osTheme };
}

/** Reads the saved keys it knows, and ignores a value of the wrong type. */
export function settingsThemeFromSaved(
  saved: Record<string, unknown>,
  platform: SettingsThemePlatform,
): Partial<SettingsThemeState> {
  const restored: Partial<SettingsThemeState> = {};
  const theme = savedThemeToTheme(saved.theme, platform);
  if (theme !== undefined) restored.theme = theme;
  if (platform === "mobile") {
    const osTheme = osThemeSchema.nullable().safeParse(saved.osTheme);
    if (osTheme.success) restored.osTheme = osTheme.data satisfies OsTheme | null;
  }
  return restored;
}
