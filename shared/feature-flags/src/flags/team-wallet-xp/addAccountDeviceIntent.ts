import { z } from "zod";
import { flagWith } from "../../define";

export const addAccountDeviceIntent = flagWith(
  {
    enabledCurrencyIds: z.array(z.string()).optional(),
  },
  {
    enabled: false,
    params: { enabledCurrencyIds: [] },
  },
);
