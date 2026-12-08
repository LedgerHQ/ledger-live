import type { z } from "zod";
import type { currencySettingsSchema, settingsAssetManagementSchema } from "./schema";

/** The settings of a currency with its defaults merged in, as the screens read them. */
export type CurrencySettings = z.infer<typeof currencySettingsSchema>;

/** The saved settings of a currency can hold a single value: the raw map has partial entries. */
export type SettingsAssetManagementState = z.infer<typeof settingsAssetManagementSchema>;
