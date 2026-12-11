import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { pathsOf, type LegacyDerivationMode } from "@domain/entity-derivation-mode";
import { networkFromCurrencyId } from "@domain/entity-network";
import { AccountCandidateSchema, type AccountCandidate } from "./candidate";

export function buildCandidate(
  currency: CryptoCurrency,
  legacyDerivationMode: LegacyDerivationMode,
  index: number,
): AccountCandidate {
  return AccountCandidateSchema.parse({
    network: networkFromCurrencyId(currency.id),
    legacyDerivationMode,
    index,
    ...pathsOf(currency, legacyDerivationMode, index),
  });
}
