import { UnitSchema } from "@domain/entity-currency-unit";
import { z } from "zod";

export const currencySettingsSchema = z.object({
  confirmationsNb: z.number(),
  unit: UnitSchema,
});

export const settingsAssetManagementSchema = z.object({
  hideEmptyTokenAccounts: z.boolean(),
  filterTokenOperationsZeroAmount: z.boolean(),
  hideSmallValueTokenOperations: z.boolean(),
  /** Ids of the tokens the user hid. */
  blacklistedTokenIds: z.array(z.string()),
  /** Settings of the user per currency ticker. */
  currenciesSettings: z.record(z.string(), currencySettingsSchema.partial()),
  /** Whether the send flow no longer asks about a missing memo. */
  doNotAskAgainSkipMemo: z.boolean(),
});
