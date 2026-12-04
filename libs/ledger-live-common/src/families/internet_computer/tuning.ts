import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import {
  DEFAULT_MIN_NEURON_STAKE,
  DEFAULT_TRANSFER_FEE,
  getMinNeuronStake,
  getTransferFee,
} from "@ledgerhq/coin-internet_computer/tuning";
import type { IcpCurrencyConfig } from "@ledgerhq/coin-internet_computer/config";
import { IcpInvalidConfigError } from "@ledgerhq/coin-internet_computer/errors";
import { log } from "@ledgerhq/logs";
import { getCurrencyConfiguration } from "../../config";

export * from "@ledgerhq/coin-internet_computer/tuning";

/**
 * Reads a tuning value for a React render. An invalid config is logged and answers `fallback`
 * rather than breaking the staking screens.
 */
function readForRender<T>(
  currency: CryptoCurrency,
  read: (config: IcpCurrencyConfig) => T,
  fallback: T,
): T {
  try {
    return read(getCurrencyConfiguration<IcpCurrencyConfig>(currency.id));
  } catch (error) {
    if (!(error instanceof IcpInvalidConfigError)) throw error;
    log("internet_computer", error.message);
    return fallback;
  }
}

/** The fee of a ledger transfer, in e8s. */
export const getIcpTransferFee = (currency: CryptoCurrency): bigint =>
  readForRender(currency, getTransferFee, BigInt(DEFAULT_TRANSFER_FEE));

/** The minimum stake of a neuron, in e8s. */
export const getIcpMinNeuronStake = (currency: CryptoCurrency): bigint =>
  readForRender(currency, getMinNeuronStake, BigInt(DEFAULT_MIN_NEURON_STAKE));
