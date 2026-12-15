import { z } from "zod";

export const themeSchema = z.enum(["system", "light", "dark"]);

export const osThemeSchema = z.enum(["light", "dark"]);

export const settingsThemeSchema = z.object({
  /** The theme the user picked: `system` follows the operating system. */
  theme: themeSchema,
  /** The theme of the operating system, when the app knows it. */
  osTheme: osThemeSchema.nullable(),
});
