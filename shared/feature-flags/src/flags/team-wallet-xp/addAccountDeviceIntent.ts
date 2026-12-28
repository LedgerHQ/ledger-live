import { z } from "zod";
import { flagWith } from "../../define";

export const addAccountDeviceIntent = flagWith(
  {
    excludedCurrencyIds: z.array(z.string()).optional(),
  },
  {
    enabled: false,
    params: { excludedCurrencyIds: [] },
  },
);
