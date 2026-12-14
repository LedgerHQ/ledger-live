import { z } from "zod";
import { flagWith } from "../../define";

export const ptxEarnSolStaking = flagWith({
  accountPage: z.boolean().optional(),
  validators: z
    .array(
      z.object({
        voteAccount: z.string(),
        provider: z.string().optional(),
        icon: z.string().optional(),
      }),
    )
    .optional(),
});
