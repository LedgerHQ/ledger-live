import type { z } from "zod";
import type { settingsLanguageSchema } from "./schema";

export type SettingsLanguageState = z.infer<typeof settingsLanguageSchema>;
