import { z } from "zod";

export const settingsNotificationsSchema = z.object({
  areNotificationsAllowed: z.boolean(),
  announcementsCategory: z.boolean(),
  largeMoverCategory: z.boolean(),
  transactionsAlertsCategory: z.boolean(),
  totalMarketCap: z.boolean(),
  topGainersLosers: z.boolean(),
});
