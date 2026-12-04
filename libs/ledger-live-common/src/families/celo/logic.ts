import type { CeloCoinConfig } from "@ledgerhq/coin-celo/config";
import { CeloInvalidConfigError } from "@ledgerhq/coin-celo/errors";
import { DEFAULT_LEDGER_VALIDATOR, getLedgerValidator } from "@ledgerhq/coin-celo/tuning";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { log } from "@ledgerhq/logs";
import { getCurrencyConfiguration } from "../../config";

export * from "@ledgerhq/coin-celo/logic";

/**
 * The validator group shown as the Ledger one, from the currency's coin config. An invalid config
 * is logged and answers the default rather than breaking the staking screens.
 */
export function getCeloLedgerValidator(currency: CryptoCurrency): string {
  try {
    return getLedgerValidator(getCurrencyConfiguration<CeloCoinConfig>(currency.id));
  } catch (error) {
    if (!(error instanceof CeloInvalidConfigError)) throw error;
    log("celo", error.message);
    return DEFAULT_LEDGER_VALIDATOR;
  }
}
