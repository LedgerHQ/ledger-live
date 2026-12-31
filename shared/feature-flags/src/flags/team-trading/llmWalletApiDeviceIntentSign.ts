import { z } from "zod";
import { flagWith } from "../../define";

export const llmWalletApiDeviceIntentSign = flagWith(
  {
    variantId: z.string(),
    enabledManifestIds: z.array(z.string()),
    feeSelectionManifestIds: z.array(z.string()).optional(),
  },
  {
    enabled: false,
    params: {
      variantId: "control",
      enabledManifestIds: ["swap-live-app-stg-aws", "ledger-wallet-connect"],
      feeSelectionManifestIds: ["ledger-wallet-connect"],
    },
  },
);
