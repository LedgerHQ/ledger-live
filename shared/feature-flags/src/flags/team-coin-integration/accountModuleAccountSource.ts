import { z } from "zod";
import { flagWith } from "../../define";

/** The currencies, by id, whose accounts are served by the account module. */
export const accountModuleAccountSource = flagWith(
  { currencies: z.array(z.string()) },
  { enabled: false, params: { currencies: [] } },
);
