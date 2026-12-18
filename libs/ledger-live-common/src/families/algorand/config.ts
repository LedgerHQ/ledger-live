import { algorandDefaults } from "@ledgerhq/coin-algorand/config";
import type { ConfigSchema } from "@ledgerhq/live-config/LiveConfig";
import { currencyDefaultsToLiveConfig } from "../../config";

export const algorandConfig: ConfigSchema = {
  ...currencyDefaultsToLiveConfig(algorandDefaults),
};
