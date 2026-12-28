import type { CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { log } from "@ledgerhq/logs";
import { CurrencyRegionRestrictedError } from "../../errors";
import { getCurrencyRegionReadiness } from "../../families/evm/bridge/api";

// A blocked region gets a redirect to the compliance page instead of the backend. axios follows it
// and replays the request there, where a POST answers 405.
const COMPLIANCE_STATUS = 405;

export function isRegionRestrictionCheckEnabled(config: CurrencyConfig | undefined): boolean {
  return config?.checkRegionRestriction === true;
}

export function isRegionRestrictedFailure(
  error: unknown,
  config: CurrencyConfig | undefined,
): boolean {
  if (!isRegionRestrictionCheckEnabled(config)) return false;

  const status = (error as { status?: unknown })?.status;
  return status === COMPLIANCE_STATUS;
}

export function hasCurrencyRegionCheck(currency: CryptoCurrency): boolean {
  return getCurrencyRegionReadiness(currency.id) !== undefined;
}

/**
 * Throws CurrencyRegionRestrictedError when the currency's region probe reports a restriction.
 * A ready probe, a currency without a probe and a probe that fails all resolve: an outage is not a
 * restriction.
 */
export async function assertCurrencyNotRegionRestricted(currency: CryptoCurrency): Promise<void> {
  const readiness = getCurrencyRegionReadiness(currency.id);
  if (!readiness) return;

  const result = await readiness(currency).catch(error => {
    log("generic-coin-framework", "region probe failed, letting the flow continue", {
      currencyId: currency.id,
      error,
    });
    return undefined;
  });

  if (result && !result.ready && result.reason === "geoRestricted") {
    throw new CurrencyRegionRestrictedError(currency.name);
  }
}
