import type { z } from "zod";
import type { settingsNotificationsSchema } from "./schema";

export type SettingsNotificationsState = z.infer<typeof settingsNotificationsSchema>;
