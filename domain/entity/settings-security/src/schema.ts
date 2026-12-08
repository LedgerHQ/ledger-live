import { z } from "zod";

export const settingsSecuritySchema = z.object({
  hideBalance: z.boolean(),
  mevProtection: z.boolean(),
  /** Minutes of inactivity before the app locks, `-1` for never. Desktop only. */
  autoLockTimeout: z.number(),
});
