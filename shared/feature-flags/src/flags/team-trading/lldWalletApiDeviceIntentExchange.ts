import { z } from "zod";
import { flagWith } from "../../define";

export const lldWalletApiDeviceIntentExchange = flagWith(
  {
    variantId: z.string(),
    enabledManifestIds: z.array(z.string()),
  },
  {
    enabled: false,
    params: { variantId: "control", enabledManifestIds: [] },
  },
);
