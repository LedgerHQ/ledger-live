import type { CryptoAsset } from "../types";

type CryptoAssetSourceUnit = Readonly<{ code: string; magnitude: number }>;

/** A crypto currency as the apps give it, e.g. a `CryptoCurrency`. */
export type CryptoAssetSource<TUnit extends CryptoAssetSourceUnit = CryptoAssetSourceUnit> =
  Readonly<{ id: string; name: string; ticker: string; units: readonly TUnit[] }>;

export type CryptoAssetSourceSettings = Readonly<{
  confirmationsNb: number;
  unit: CryptoAssetSourceUnit;
}>;

export type CryptoAssetConfirmationsLimits = Readonly<{ min: number; max: number }>;

/** The unit id the section works with: its magnitude, unique among the units of a currency. */
export const cryptoAssetUnitId = (unit: CryptoAssetSourceUnit): string => String(unit.magnitude);

export function findCryptoAssetUnit<TUnit extends CryptoAssetSourceUnit>(
  currency: CryptoAssetSource<TUnit>,
  unitId: string,
): TUnit | undefined {
  return currency.units.find(unit => cryptoAssetUnitId(unit) === unitId);
}

/** The asset the section shows, without confirmations when the currency has no limits for them. */
export function toCryptoAsset(
  currency: CryptoAssetSource,
  settings: CryptoAssetSourceSettings,
  confirmationsLimits?: CryptoAssetConfirmationsLimits | null,
): CryptoAsset {
  return {
    id: currency.id,
    name: currency.name,
    ticker: currency.ticker,
    ...(confirmationsLimits && {
      confirmations: {
        value: settings.confirmationsNb,
        min: confirmationsLimits.min,
        max: confirmationsLimits.max,
      },
    }),
    units: currency.units.map(unit => ({ id: cryptoAssetUnitId(unit), code: unit.code })),
    unitId: cryptoAssetUnitId(settings.unit),
  };
}
