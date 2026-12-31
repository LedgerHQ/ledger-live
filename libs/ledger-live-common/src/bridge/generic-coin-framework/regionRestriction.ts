import type { CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { log } from "@ledgerhq/logs";
import { CurrencyRegionRestrictedError } from "../../errors";
import { getBridgeApi } from "./bridge";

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

const regionCheckByCurrencyId = new Map<string, Promise<boolean>>();

// React's use() reads these fields to return a settled promise's value without suspending.
function annotateForUse(promise: Promise<boolean>): Promise<boolean> {
  const annotated: Promise<boolean> & { status?: "fulfilled"; value?: boolean } = promise;
  void promise.then(value => {
    annotated.status = "fulfilled";
    annotated.value = value;
  });
  return promise;
}

/**
 * Whether the currency has a region probe. Returns the same promise for a currency on every call,
 * so a React `use()` can read it. A family that fails to load counts as having none, and that answer
 * is kept: a new promise on each render would suspend the caller forever.
 */
export function hasCurrencyRegionCheck(currency: CryptoCurrency): Promise<boolean> {
  const cached = regionCheckByCurrencyId.get(currency.id);
  if (cached) return cached;

  const check = annotateForUse(
    getBridgeApi(currency, currency.family).then(
      api => api.getCurrencyRegionReadiness !== undefined,
      error => {
        log("generic-coin-framework", "bridge failed to load, skipping the region check", {
          currencyId: currency.id,
          error,
        });
        return false;
      },
    ),
  );
  void check.then(hasCheck => settledRegionCheckByCurrencyId.set(currency.id, hasCheck));
  regionCheckByCurrencyId.set(currency.id, check);
  return check;
}

const settledRegionCheckByCurrencyId = new Map<string, boolean>();

/** The answer of `hasCurrencyRegionCheck` once it has settled, so a caller can act at once. */
export function getSettledCurrencyRegionCheck(currency: CryptoCurrency): boolean | undefined {
  return settledRegionCheckByCurrencyId.get(currency.id);
}

/**
 * Throws CurrencyRegionRestrictedError when the currency's region probe reports a restriction.
 * A ready probe, a currency without a probe and a probe that fails all resolve: an outage is not a
 * restriction.
 */
export async function assertCurrencyNotRegionRestricted(currency: CryptoCurrency): Promise<void> {
  const result = await getBridgeApi(currency, currency.family)
    .then(api => api.getCurrencyRegionReadiness?.(currency))
    .catch(error => {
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
