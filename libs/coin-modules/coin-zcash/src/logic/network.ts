export type ZcashNetwork = "mainnet" | "testnet";

/**
 * The Zcash network a currency's addresses belong to. `zcash_regtest` keeps the
 * mainnet encodings by design (see its currency definition).
 */
export function zcashNetworkOf(currencyId: string): ZcashNetwork {
  return currencyId === "zcash_testnet" ? "testnet" : "mainnet";
}

/** ZIP 280 NU8 activation heights. */
export const ZCASH_MAINNET_NU8_ACTIVATION_HEIGHT = 3_685_000;
export const ZCASH_TESTNET_NU8_ACTIVATION_HEIGHT = 4_726_000;

const NU8_ACTIVATION_HEIGHT_BY_CURRENCY: Record<string, number> = {
  zcash: ZCASH_MAINNET_NU8_ACTIVATION_HEIGHT,
  zcash_testnet: ZCASH_TESTNET_NU8_ACTIVATION_HEIGHT,
};

/** The currency network's NU8 activation height; none on regtest, which schedules its upgrades itself. */
export function nu8ActivationHeightOf(currencyId: string): number | undefined {
  return NU8_ACTIVATION_HEIGHT_BY_CURRENCY[currencyId];
}
