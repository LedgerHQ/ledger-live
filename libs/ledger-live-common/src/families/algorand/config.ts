import { algorandDefaults } from "@ledgerhq/coin-algorand/config";
import type { ConfigSchema } from "@ledgerhq/live-config/LiveConfig";
import { currencyDefaultsToLiveConfig } from "../../config";

export const algorandConfig: ConfigSchema = {
  config_algorand_generic_bridge: { type: "boolean", default: false },
  ...currencyDefaultsToLiveConfig(algorandDefaults),
};
