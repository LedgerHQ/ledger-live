import type { TonCoinConfig, TonContext } from "../config";

export const TON_API_MOCKED = "https://ton.mocked/api/v3";

/** Shaped like the shipped `config_currency_ton` default, which names the currency "Gram". */
export const mockTonConfig: TonCoinConfig = {
  status: { type: "active" },
  name: "Gram",
  unit: { name: "GRAM", code: "GRAM", magnitude: 9 },
  node: { url: TON_API_MOCKED },
};

export const createMockTonContext = (
  config: TonCoinConfig = mockTonConfig,
  logger: TonContext["logger"] = () => {},
): TonContext => ({
  config: () => Promise.resolve(config),
  logger,
});
