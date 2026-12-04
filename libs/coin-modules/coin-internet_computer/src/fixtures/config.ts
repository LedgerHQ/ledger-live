import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { type IcpContext, type IcpCurrencyConfig, internet_computerDefaults } from "../config";
import { getParams } from "../tuning";

export const icpConfig: IcpCurrencyConfig = internet_computerDefaults.internet_computer;

export const GATEWAY_URL = icpConfig.gateway.url;

/** The fee and minimum stake the default config resolves to. */
export const icpParams = getParams(icpConfig);

export const noopLogger: Logger = () => {};

export const createMockContext = (
  resolve: IcpCurrencyConfig | (() => IcpCurrencyConfig) = icpConfig,
): IcpContext => ({
  config: () => Promise.resolve(typeof resolve === "function" ? resolve() : resolve),
  logger: noopLogger,
});
