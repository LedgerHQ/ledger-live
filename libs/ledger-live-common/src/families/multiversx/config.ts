import { multiversxDefaults } from "@ledgerhq/coin-multiversx/config";
import type { ConfigSchema } from "@ledgerhq/live-config/LiveConfig";
import { currencyDefaultsToLiveConfig } from "../../config";

export const multiversxConfig: ConfigSchema = {
  config_multiversx_generic_bridge: { type: "boolean", default: false },
  ...currencyDefaultsToLiveConfig({ elrond: multiversxDefaults.elrond }),
};
