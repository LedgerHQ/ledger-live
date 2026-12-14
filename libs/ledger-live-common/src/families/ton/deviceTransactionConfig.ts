import type { TonCoinConfig } from "@ledgerhq/coin-ton/config";
import { makeGetDeviceTransactionConfig } from "@ledgerhq/coin-ton/deviceTransactionConfig";
import { buildContext } from "../../bridge/generic-coin-framework/api/context";

export default makeGetDeviceTransactionConfig(buildContext<TonCoinConfig>("ton"));
