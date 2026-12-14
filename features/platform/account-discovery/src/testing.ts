import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { LegacyDerivationMode } from "@domain/entity-derivation-mode";
import type { AccountCandidate } from "./candidate";
import { buildCandidate } from "./candidate.internals";
import {
  offersNewAccount as offersNewAccountIn,
  scanOf as scanModeOf,
  type ModeScan,
} from "./scan.internals";
import type { ScanRules } from "./scanRules";

/** The candidate of an account index in a legacy derivation mode, as a scan builds it. */
export function candidateOf(
  currency: CryptoCurrency,
  legacyDerivationMode: LegacyDerivationMode,
  index: number,
): AccountCandidate {
  return buildCandidate(currency, legacyDerivationMode, index);
}

/** How a scan bounds a mode under the scan rules, to compare it with the legacy scan. */
export function scanOf(
  currency: CryptoCurrency,
  legacyDerivationMode: LegacyDerivationMode,
  rules: ScanRules = {},
): ModeScan {
  return scanModeOf(currency, legacyDerivationMode, rules);
}

/** Whether a scan offers the first empty account of a mode as one to create, to compare it with the legacy scan. */
export function offersNewAccount(
  currency: CryptoCurrency,
  legacyDerivationMode: LegacyDerivationMode,
  rules: ScanRules = {},
): boolean {
  return offersNewAccountIn(currency, legacyDerivationMode, rules);
}
