import type { AssetInfo, Unit } from "@ledgerhq/coin-module-framework/api/index";
import BigNumber from "bignumber.js";

export const SUN_PER_TRX = 1_000_000;
export const ONE_TRX = new BigNumber(SUN_PER_TRX);
export const STANDARD_FEES_NATIVE = new BigNumber(270000);
export const ACTIVATION_FEES = ONE_TRX.multipliedBy(1.1); // ONE TRX fee + 0.1 TRX activation cost
export const STANDARD_FEES_TRC_20 = ONE_TRX.multipliedBy(13.7409);

// The memo fee is a chain parameter (`getMemoFee`, TIP-387) read live from the chain; this is the
// pessimistic stand-in used only when chain parameters are unreachable, set to mainnet's 1 TRX.
export const MEMO_FEE_PESSIMISTIC = ONE_TRX;

// `withdrawBalance` claims the whole accrued reward and then locks the account for 24h. Read by both
// `validateIntent` (which rejects a premature claim) and `getStakes` (which offers `claim_reward`).
export const REWARD_WITHDRAW_COOLDOWN_MS = 24 * 60 * 60 * 1000;

// Fee-option ids surfaced by `listFeeOptions` and routed on by `estimateFees` (ADR-050 Option 3).
// Kept in this low-level constants module — not the `logic` barrel — so `api/index.ts` can import
// them without the `jest.mock("../logic")` in its tests blanking them out. `listFeeOptions` and the
// `estimateFees` routing must agree on these exact strings, or a user's selection silently falls
// back to the standard path.
export const STANDARD_FEE_OPTION_ID = "standard" as const;
export const TRONIFY_FEE_OPTION_ID = "tronify" as const;
export const TRONIFY_TRX_FEE_OPTION_ID = "tronify-trx" as const;

// TRX's own unit and identity, used to format user-facing fee amounts in validation errors.
// Hardcoded rather than resolved from a CryptoCurrency: `logic/` must not reach into live-common's
// currency registry (coin-modules restricted imports), and these are fixed chain constants.
// Mirrors domain/entity/currency-crypto/src/currencies/tron.ts.
export const TRX_UNIT = { name: "TRX", code: "TRX", magnitude: 6 };
export const TRX_TICKER = "TRX";
export const TRX_CURRENCY_NAME = "Tron";

/** Energy-rent delivery poll cadence and hard timeout (ms). Tunable to Tronify's typical delivery time. */
export const ENERGY_RENT_POLL_INTERVAL_MS = 3_000;
export const ENERGY_RENT_POLL_TIMEOUT_MS = 120_000;

// The rental is already paid for by the time we poll, so a transient Tronify error must not abandon
// it. `network()` retries GETs only and Tronify's status call is a POST, so the tolerance lives here.
export const ENERGY_RENT_POLL_MAX_CONSECUTIVE_ERRORS = 5;

// Tronify builds payments that expire about six minutes out. Retry stays off until a sent payment
// expires, so this also bounds that wait; the slack absorbs a slow local clock.
export const ENERGY_RENT_PAYMENT_MAX_EXPIRY_MS = ENERGY_RENT_POLL_TIMEOUT_MS + 5 * 60_000;

const APP_UPLOAD_MARGIN_MS = 30_000;
const DEVICE_SIGNING_TIME_MS = 30_000;
export const ENERGY_RENT_PAYMENT_MIN_TIME_LEFT_MS = APP_UPLOAD_MARGIN_MS + DEVICE_SIGNING_TIME_MS;

// Tronify builds its payments with fee_limit 100 TRX, above the 50 TRX coin-tron gives its own
// TRC-20 transfers, so the payment needs its own bound.
export const ENERGY_RENT_PAYMENT_MAX_FEE_LIMIT = 100_000_000;

// About 1.5× what burning TRX for a USDT transfer to an empty recipient cost in October 2026
// (195k energy at 100 sun, TRX at $0.34), so a real rental clears it with room to spare.
export const DEFAULT_TRONIFY_MAX_RENT_AMOUNT = 10;
// The same 1.5× in TRX: 195k energy × 100 sun × 1.5 = 29.25.
export const DEFAULT_TRONIFY_MAX_RENT_AMOUNT_TRX = 30;

// Tronify's price can move between the Review quote and the order.
export const DEFAULT_TRONIFY_RENT_PRICE_MARGIN = 0.05;

/** The asset a sponsored fee is paid in, with the unit the Send flow displays it in.
 * The framework's `AssetInfo` only identifies an asset, so the sponsored seam carries the unit itself. */
export type SponsoredFeeAsset = AssetInfo & { unit: Unit };

/** What a Tronify rent can be paid in. */
export type RentPayCoin = "USDT" | "TRX";

// Rounded up from real payments: 345 bytes in USDT; in TRX 267, or 268 from about 2.1 TRX.
export const RENT_PAYMENT_SIZE: Record<RentPayCoin, number> = { USDT: 350, TRX: 270 };

/** The asset of a rent paid in USDT. */
export const TRONIFY_PAY_ASSET = {
  type: "trc20",
  assetReference: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  unit: { name: "USDT", code: "USDT", magnitude: 6 },
} as const;

const RENT_PAY_ASSETS: Record<RentPayCoin, SponsoredFeeAsset> = {
  USDT: TRONIFY_PAY_ASSET,
  TRX: { type: "native", unit: TRX_UNIT },
};

/** The pay coin a provider's coin code names, or null when rent cannot be paid in it. */
export function parseRentPayCoin(code: unknown): RentPayCoin | null {
  const payCoin = typeof code === "string" ? code.toUpperCase() : null;
  return payCoin === "USDT" || payCoin === "TRX" ? payCoin : null;
}

/** What pays the rent of a Tronify fee option, or null for any other option. */
export function rentPayCoinOf(feeOptionId: string | undefined): RentPayCoin | null {
  if (feeOptionId === TRONIFY_FEE_OPTION_ID) return "USDT";
  return feeOptionId === TRONIFY_TRX_FEE_OPTION_ID ? "TRX" : null;
}

/** Whether `asset` is the USDT Tronify takes as payment. */
export function isTronifyPayAsset(asset: AssetInfo): boolean {
  return (
    asset.type === TRONIFY_PAY_ASSET.type &&
    "assetReference" in asset &&
    asset.assetReference === TRONIFY_PAY_ASSET.assetReference
  );
}

/** A fresh copy per call, so a caller mutating the result never leaks into the shared constant. */
export function tronifyPayAsset(payCoin: RentPayCoin): SponsoredFeeAsset {
  const asset = RENT_PAY_ASSETS[payCoin];
  return { ...asset, unit: { ...asset.unit } };
}

/** A decimal amount of `payCoin` in its base units, rounded up so a sub-unit amount never
 * under-states the rent. NaN when `amount` does not parse. */
export function payAssetBaseUnits(amount: BigNumber.Value, payCoin: RentPayCoin): BigNumber {
  return new BigNumber(amount)
    .shiftedBy(RENT_PAY_ASSETS[payCoin].unit.magnitude)
    .integerValue(BigNumber.ROUND_CEIL);
}
