import type { SuiCoinConfig } from "@ledgerhq/coin-sui/config";
import { SuiInvalidConfigError } from "@ledgerhq/coin-sui/errors";
import { DEFAULT_LEDGER_VALIDATOR, getLedgerValidator } from "@ledgerhq/coin-sui/tuning";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { getCurrencyConfiguration } from "../../config";
import { suiContext } from "./context";

// Encapsulate for LLD et LLM
export * from "@ledgerhq/coin-sui/logic";

/**
 * The validator shown as the Ledger one, from the currency's coin config. An invalid config is
 * logged and answers the default rather than breaking the staking screens.
 */
export function getSuiLedgerValidator(currency: CryptoCurrency): string {
  try {
    return getLedgerValidator(getCurrencyConfiguration<SuiCoinConfig>(currency.id));
  } catch (error) {
    if (!(error instanceof SuiInvalidConfigError)) throw error;
    suiContext.logger("warn", "sui:ledger-validator-fallback", { error: error.message });
    return DEFAULT_LEDGER_VALIDATOR;
  }
}
