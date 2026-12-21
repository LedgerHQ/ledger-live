import { flagWith } from "../../define";
import { z } from "zod";

export const accountModuleAccountSource = flagWith(
  { currencies: z.array(z.string()) },
  { enabled: false, params: { currencies: [] } },
);
