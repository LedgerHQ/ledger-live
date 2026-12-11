import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import {
  derivationModesOf,
  modeSpecOf,
  type LegacyDerivationMode,
} from "@domain/entity-derivation-mode";
import type { ScanRules } from "./scanRules";

/** The most account indexes a mode is scanned over, as in the legacy scan. */
export const MAX_ACCOUNT_INDEX = 255;

/** Per family, the modes whose first empty account is offered for creation, besides the standard one and segwit. */
const CREATABLE_MODES_BY_FAMILY: ReadonlyMap<
  CryptoCurrency["family"],
  readonly LegacyDerivationMode[]
> = new Map([["bitcoin", ["", "native_segwit", "taproot"]]]);

export type ModeScan = {
  readonly startsAt: number;
  /** Exclusive upper bound of the account index. */
  readonly stopAt: number;
  readonly mandatoryEmptyAccountSkip: number;
  readonly supportsIndex: (index: number) => boolean;
};

export function scanOf(
  currency: CryptoCurrency,
  mode: LegacyDerivationMode,
  rules: ScanRules = {},
): ModeScan {
  const spec = modeSpecOf(currency, mode);
  return {
    startsAt: spec.startsAt,
    stopAt: spec.isIterable ? MAX_ACCOUNT_INDEX : 1,
    mandatoryEmptyAccountSkip: Math.max(spec.gapLimit, rules.keychainObservableRange ?? 0),
    supportsIndex: spec.supportsIndex,
  };
}

/** Whether the first empty account of the mode is offered as one the user can create. */
export function offersNewAccount(
  currency: CryptoCurrency,
  mode: LegacyDerivationMode,
  rules: ScanRules = {},
): boolean {
  const modes = derivationModesOf(currency, { includeInvalid: rules.scanForInvalidPaths });
  if (modes.at(-1) === mode || mode === "segwit") return true;
  if (mode === "" && rules.showLegacyNewAccount) return true;
  return CREATABLE_MODES_BY_FAMILY.get(currency.family)?.includes(mode) ?? false;
}
