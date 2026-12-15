import { useCallback, useMemo } from "react";
import {
  findCryptoAssetUnit,
  toCryptoAsset,
  type CryptoAssetsPort,
} from "@features/flow-settings-asset-management";
import { updateCurrencySettings } from "~/actions/settings";
import { useDispatch, useSelector, useStore } from "~/context/hooks";
import { currencySettingsDefaults } from "~/helpers/CurrencySettingsDefaults";
import { cryptoCurrenciesSelector } from "~/reducers/accounts";
import { currencySettingsSelector } from "~/reducers/settings";
import type { State } from "~/reducers/types";

const settingsSelector = (state: State) => state.settingsAssetManagement;

/**
 * The crypto assets of the user's accounts that have a confirmations setting, as the legacy
 * Crypto assets list shows them, with their settings from the legacy store. Changes are saved per
 * ticker, as the legacy currency settings screen does. A unit change also saves the confirmations
 * of the store at that moment, since the sync reads no default once the ticker has an entry.
 */
export function useCryptoAssetsSettings(): CryptoAssetsPort {
  const dispatch = useDispatch();
  const store = useStore();
  const currencies = useSelector(cryptoCurrenciesSelector);
  const settings = useSelector(settingsSelector);

  const assets = useMemo(
    () =>
      currencies.flatMap(currency => {
        const { confirmationsNb } = currencySettingsDefaults(currency);
        if (!confirmationsNb) return [];
        return [
          toCryptoAsset(
            currency,
            currencySettingsSelector(settings, { currency }),
            confirmationsNb,
          ),
        ];
      }),
    [currencies, settings],
  );

  const setConfirmations = useCallback(
    (assetId: string, value: number) => {
      const currency = currencies.find(candidate => candidate.id === assetId);
      if (!currency) return;
      dispatch(
        updateCurrencySettings({ ticker: currency.ticker, patch: { confirmationsNb: value } }),
      );
    },
    [currencies, dispatch],
  );

  const setUnit = useCallback(
    (assetId: string, id: string) => {
      const currency = currencies.find(candidate => candidate.id === assetId);
      const unit = currency && findCryptoAssetUnit(currency, id);
      if (!currency || !unit) return;
      const { confirmationsNb } = currencySettingsSelector(
        store.getState().settingsAssetManagement,
        {
          currency,
        },
      );
      dispatch(
        updateCurrencySettings({ ticker: currency.ticker, patch: { unit, confirmationsNb } }),
      );
    },
    [currencies, store, dispatch],
  );

  return useMemo(
    () => ({ assets, setConfirmations, setUnit }),
    [assets, setConfirmations, setUnit],
  );
}
