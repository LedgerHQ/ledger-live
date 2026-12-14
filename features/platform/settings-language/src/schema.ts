import { z } from "zod";

export const settingsLanguageSchema = z.object({
  /** The language the user picked, `null` while the app follows the system. */
  language: z.string().nullable(),
  /** The locale the user picked, used to format numbers and dates; `null` while unknown. */
  locale: z.string().nullable(),
  /** Deprecated, desktop only: the end of a locale saved by an old version, such as "BE". */
  region: z.string().nullable(),
  /** Mobile only: whether the user picked the language, as opposed to the system choosing it. */
  languageIsSetByUser: z.boolean(),
});
