import type { ZcashConfig } from "../config";

export type ZcashNetwork = "mainnet" | "testnet";

/**
 * The Zcash network a currency's addresses belong to. `zcash_regtest` keeps the
 * mainnet encodings by design (see its currency definition).
 */
export function zcashNetworkOf(currencyId: string): ZcashNetwork {
  return currencyId === "zcash_testnet" ? "testnet" : "mainnet";
}

/** The testnet NU8 height the bundled zcash-utils also schedules. */
export const ZCASH_TESTNET_NU8_ACTIVATION_HEIGHT = 4_726_000;

/**
 * The NU8 activation height the coin config sets, or `undefined` when it sets none or a value
 * that is not a positive integer. The libraries reject a height at or below NU7.
 */
export function nu8ActivationHeightOf(nu8: ZcashConfig["nu8"]): number | undefined {
  const height: unknown = nu8?.activationHeight;
  return Number.isSafeInteger(height) && (height as number) > 0 ? (height as number) : undefined;
}
