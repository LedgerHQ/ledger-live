import type { z } from "zod";
import type { settingsCurrencySchema } from "./schema";

export type SettingsCurrencyState = z.infer<typeof settingsCurrencySchema>;
