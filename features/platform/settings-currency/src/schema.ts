import { z } from "zod";

export const settingsCurrencySchema = z.object({
  /** The counter value the user picked: a fiat ticker such as "USD", or a crypto id such as "bitcoin". */
  counterValue: z.string(),
});
