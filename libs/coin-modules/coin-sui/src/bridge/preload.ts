import type { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import type { PreloadStrategy } from "@ledgerhq/types-live";
import { resolveContext, type SuiContext } from "../config";
import { setSuiPreloadData } from "../network/preload-data";
import { getValidators } from "../network/sdk";
import { DEFAULT_PRELOAD_MAX_AGE_MS, getPreloadMaxAgeMs } from "../tuning";
import type { SuiPreloadData } from "../types";

/**
 * A malformed `validators.preloadMaxAgeMs`, or a config that cannot be read, falls back to the
 * default and is logged: the strategy runs before every preload, and it must not stop account
 * discovery.
 */
export const makeGetPreloadStrategy =
  (context: SuiContext) =>
  async (currency: CryptoCurrency): Promise<PreloadStrategy> => {
    try {
      return { preloadMaxAge: getPreloadMaxAgeMs(await context.config(currency.id)) };
    } catch (error) {
      context.logger("warn", "sui:preload-max-age-fallback", {
        error: error instanceof Error ? error.message : String(error),
      });
      return { preloadMaxAge: DEFAULT_PRELOAD_MAX_AGE_MS };
    }
  };

export const makePreload =
  (context: SuiContext) =>
  async (currency: CryptoCurrency): Promise<SuiPreloadData> => {
    const resolvedContext = await resolveContext(context, currency.id);
    const validators = await getValidators(resolvedContext);
    return { validators, tokens: [] };
  };

export const hydrate = (data: SuiPreloadData) => {
  if (data) {
    setSuiPreloadData({
      validators: data.validators ?? [],
      tokens: [],
    });
  }
};

export { getCurrentSuiPreloadData } from "../network/preload-data";
