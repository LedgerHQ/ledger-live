import type { z } from "zod";
import type { settingsPrivacySchema } from "./schema";

export type SettingsPrivacyState = z.infer<typeof settingsPrivacySchema>;
