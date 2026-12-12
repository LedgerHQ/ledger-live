import { filecoinDefaults } from "@ledgerhq/coin-filecoin/config";
import type { ConfigSchema } from "@ledgerhq/live-config/LiveConfig";
import { currencyDefaultsToLiveConfig } from "../../config";

export const fileCoinConfig: ConfigSchema = {
  config_filecoin_generic_bridge: {
    type: "boolean",
    default: false,
  },
  ...currencyDefaultsToLiveConfig(filecoinDefaults),
};
