import { z } from "zod";
import { flagWith } from "../../define";

export const newReceiveFlow = flagWith(
  {
    excludedCurrencyIds: z.array(z.string()),
  },
  {
    enabled: false,
    params: { excludedCurrencyIds: [] },
  },
);
