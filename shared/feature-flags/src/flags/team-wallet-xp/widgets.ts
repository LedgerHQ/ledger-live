import { z } from "zod";
import { flagWith } from "../../define";

export const widgets = flagWith({
  market: z.boolean().optional(),
  balance: z.boolean().optional(),
});
