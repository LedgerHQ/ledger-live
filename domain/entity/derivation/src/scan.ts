import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { derivationModesOf as modesOf, modeSpecOf, pathsOf } from "@domain/entity-derivation-mode";
import { networkFromCurrencyId } from "@domain/entity-network";
import { AccountCandidateSchema, type AccountCandidate, type DerivationMode } from "./schema";

/** The most account indexes a mode is scanned over, as in the legacy scan. */
export const MAX_ACCOUNT_INDEX = 255;

const CREATABLE_MODES_BY_FAMILY: ReadonlyMap<CryptoCurrency["family"], readonly DerivationMode[]> =
  new Map([["bitcoin", ["", "native_segwit", "taproot"]]]);

export type ScanRules = {
  /** `KEYCHAIN_OBSERVABLE_RANGE`: a floor for every mode's gap limit. */
  readonly keychainObservableRange?: number;
  /** `SHOW_LEGACY_NEW_ACCOUNT`: offer a new account in the legacy "" mode. */
  readonly showLegacyNewAccount?: boolean;
  /** `SCAN_FOR_INVALID_PATHS`: also scan the modes marked `isInvalid`. */
  readonly scanForInvalidPaths?: boolean;
};

export type ModeScan = {
  readonly startsAt: number;
  /** Exclusive upper bound of the account index. */
  readonly stopAt: number;
  readonly mandatoryEmptyAccountSkip: number;
  readonly supportsIndex: (index: number) => boolean;
};

/** The modes a currency is scanned with, in scan order. By convention the last is the standard one. */
export function derivationModesOf(
  currency: CryptoCurrency,
  rules: ScanRules = {},
): DerivationMode[] {
  return modesOf(currency, { includeInvalid: rules.scanForInvalidPaths });
}

export function scanOf(
  currency: CryptoCurrency,
  mode: DerivationMode,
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
  mode: DerivationMode,
  rules: ScanRules = {},
): boolean {
  const modes = derivationModesOf(currency, rules);
  if (modes.at(-1) === mode || mode === "segwit") return true;
  if (mode === "" && rules.showLegacyNewAccount) return true;
  return CREATABLE_MODES_BY_FAMILY.get(currency.family)?.includes(mode) ?? false;
}

export function candidateOf(
  currency: CryptoCurrency,
  mode: DerivationMode,
  index: number,
): AccountCandidate {
  return AccountCandidateSchema.parse({
    network: networkFromCurrencyId(currency.id),
    derivationMode: mode,
    index,
    ...pathsOf(currency, mode, index),
  });
}
