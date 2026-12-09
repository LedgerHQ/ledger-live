import type { z } from "zod";
import type { osThemeSchema, settingsThemeSchema, themeSchema } from "./schema";

export type Theme = z.infer<typeof themeSchema>;
export type OsTheme = z.infer<typeof osThemeSchema>;
export type SettingsThemeState = z.infer<typeof settingsThemeSchema>;
