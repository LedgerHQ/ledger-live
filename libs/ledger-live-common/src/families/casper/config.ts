import { casperDefaults } from "@ledgerhq/coin-casper/config";
import type { ConfigSchema } from "@ledgerhq/live-config/LiveConfig";
import { currencyDefaultsToLiveConfig } from "../../config";

export const casperConfig: ConfigSchema = currencyDefaultsToLiveConfig(casperDefaults);
