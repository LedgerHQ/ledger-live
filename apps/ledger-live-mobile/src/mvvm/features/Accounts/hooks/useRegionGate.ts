import { useCallback } from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  assertCurrencyNotRegionRestricted,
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

const toCryptoCurrency = (currency: CryptoOrTokenCurrency): CryptoCurrency =>
  currency.type === "CryptoCurrency" ? currency : getCryptoCurrencyById(currency.parentCurrencyId);

/**
 * Checks the currency's region before running `open`. A restricted region shows the region drawer
 * and closes the flow. The loader shows only when the check outlasts a short delay.
 */
export function useRegionGate<Params extends RegionGateParams>(open: (params: Params) => void) {
  const dispatch = useDispatch();
  const store = useStore();

  return useCallback(
    (params: Params) => {
      const currency = toCryptoCurrency(params.currency);
      if (!hasCurrencyRegionCheck(currency)) {
        open(params);
        return;
      }

      const drawerData = { currencyId: currency.id, currencyName: currency.name };
      let loaderShown = false;
      const loaderTimer = setTimeout(() => {
        loaderShown = true;
        dispatch(showCurrencyRegionCheck(drawerData));
      }, REGION_CHECK_LOADER_DELAY_MS);

      assertCurrencyNotRegionRestricted(currency)
        .then(
          () => false,
          error => error instanceof CurrencyRegionRestrictedError,
        )
        .then(isRestricted => {
          clearTimeout(loaderTimer);

          const dismissedWhileChecking =
            loaderShown && !store.getState().currencyRegionRestrictedDrawer.isOpen;
          if (dismissedWhileChecking) {
            params.onCloseNavigation?.();
            return;
          }
          if (isRestricted) {
            dispatch(openCurrencyRegionRestrictedDrawer(drawerData));
            params.onCloseNavigation?.();
            return;
          }
          if (loaderShown) dispatch(closeCurrencyRegionRestrictedDrawer());
          open(params);
        });
    },
    [open, dispatch, store],
  );
}
