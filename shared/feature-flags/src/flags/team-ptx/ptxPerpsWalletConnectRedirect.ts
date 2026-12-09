import { z } from "zod";
import { flagWith } from "../../define";

export const ptxPerpsWalletConnectRedirect = flagWith(
  {
    variant: z.enum(["banner", "modal"]),
    dappDomains: z.array(z.string()),
  },
  {
    enabled: false,
    params: {
      variant: "banner",
      dappDomains: ["app.hyperliquid.xyz"],
    },
  },
);
