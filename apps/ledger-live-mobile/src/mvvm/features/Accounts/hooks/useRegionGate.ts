import { useCallback, useRef } from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  assertCurrencyNotRegionRestricted,
  getSettledCurrencyRegionCheck,
  hasCurrencyRegionCheck,
} from "@ledgerhq/live-common/bridge/generic-coin-framework/regionRestriction";
import { CurrencyRegionRestrictedError } from "@ledgerhq/live-common/errors";
import { useDispatch, useStore } from "~/context/hooks";
import {
  closeCurrencyRegionRestrictedDrawer,
  openCurrencyRegionRestrictedDrawer,
  showCurrencyRegionCheck,
} from "~/reducers/currencyRegionRestrictedDrawer";

export const REGION_CHECK_LOADER_DELAY_MS = 300;

type RegionGateParams = { currency: CryptoOrTokenCurrency; onCloseNavigation?: () => void };

type Attempt = { loaderShown: boolean };

const toCryptoCurrency = (currency: CryptoOrTokenCurrency): CryptoCurrency =>
  currency.type === "CryptoCurrency" ? currency : getCryptoCurrencyById(currency.parentCurrencyId);

/**
 * Checks the currency's region before running `open`. A restricted region shows the region drawer
 * and closes the flow. The loader shows only when the check outlasts a short delay.
 */
export function useRegionGate<Params extends RegionGateParams>(open: (params: Params) => void) {
  const dispatch = useDispatch();
  const store = useStore();
  const pending = useRef<Attempt | null>(null);

  const check = useCallback(
    (params: Params, currency: CryptoCurrency) => {
      const isDismissed = ({ loaderShown }: Attempt) =>
        loaderShown && !store.getState().currencyRegionRestrictedDrawer.isOpen;
      if (pending.current && !isDismissed(pending.current)) return;

      const attempt: Attempt = { loaderShown: false };
      pending.current = attempt;
      const drawerData = { currencyId: currency.id, currencyName: currency.name };
      const loaderTimer = setTimeout(() => {
        attempt.loaderShown = true;
        dispatch(showCurrencyRegionCheck(drawerData));
      }, REGION_CHECK_LOADER_DELAY_MS);

      assertCurrencyNotRegionRestricted(currency)
        .then(
          () => false,
          error => error instanceof CurrencyRegionRestrictedError,
        )
        .then(isRestricted => {
          clearTimeout(loaderTimer);
          if (pending.current !== attempt) return;
          pending.current = null;

          if (isDismissed(attempt)) {
            params.onCloseNavigation?.();
            return;
          }
          if (isRestricted) {
            dispatch(openCurrencyRegionRestrictedDrawer(drawerData));
            params.onCloseNavigation?.();
            return;
          }
          if (attempt.loaderShown) dispatch(closeCurrencyRegionRestrictedDrawer());
          open(params);
        });
    },
    [open, dispatch, store],
  );

  return useCallback(
    (params: Params) => {
      const currency = toCryptoCurrency(params.currency);
      const proceed = (hasCheck: boolean) => (hasCheck ? check(params, currency) : open(params));
      const settled = getSettledCurrencyRegionCheck(currency);
      if (settled === undefined) void hasCurrencyRegionCheck(currency).then(proceed);
      else proceed(settled);
    },
    [check, open],
  );
}
