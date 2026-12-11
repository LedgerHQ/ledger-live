import type { z } from "zod";
import type { settingsSecuritySchema } from "./schema";

export type SettingsSecurityState = z.infer<typeof settingsSecuritySchema>;
