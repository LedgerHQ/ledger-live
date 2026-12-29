// The `zcashShielded` (desktop) and `zcashShieldedMobile` (mobile) feature flags decide
// whether @ledgerhq/coin-zcash runs its shielded engine or stays transparent-only. Every
// Zcash currency belongs to the `zcash` family, served by coin-zcash.
//
// The host app resolves its flag itself -- remote config, env override and the developer
// drawer's override folded in -- and mirrors it here, the way `setSuiTransport` /
// `setCosmosLdmkEnabled` are wired: a coin module cannot read React feature flags. The
// mirror lives in live-common rather than in the coin module because shared bridge code may
// not import coin-specific packages at runtime (enforced by
// `coin-modules/no-coin-eager-imports.test.ts`).
//
// Defaults to `false`, so a host that never sets it is transparent-only. Desktop mirrors
// `zcashShielded`, mobile mirrors `zcashShieldedMobile` (`useZcashShieldedMirror`).

let shieldedEnabled = false;
let shieldedSendSupported = true;

/** Mirror the host app's resolved Zcash shielded feature flag (see above). */
export const setZcashShieldedEnabled = (enabled: boolean): void => {
  shieldedEnabled = enabled;
};

/** Whether @ledgerhq/coin-zcash runs its shielded engine. */
export const isZcashShieldedEnabled = (): boolean => shieldedEnabled;

/** Declare whether the host's engine can build and broadcast a shielded send. */
export const setZcashShieldedSendSupported = (supported: boolean): void => {
  shieldedSendSupported = supported;
};

/** Whether sends take the shielded engine rather than the transparent-only path. */
export const isZcashShieldedSendEnabled = (): boolean => shieldedEnabled && shieldedSendSupported;

// Listed here rather than imported from the coin module, for the same eager-import reason.
const ZCASH_CURRENCY_IDS = new Set(["zcash", "zcash_testnet"]);

/** Whether `currencyId` is one of the Zcash currencies @ledgerhq/coin-zcash serves. */
export const isZcashCurrencyId = (currencyId: string): boolean =>
  ZCASH_CURRENCY_IDS.has(currencyId);
