import { useCallback, useMemo } from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { selectCurrenciesSettings } from "@domain/entity-settings-asset-management";
import {
  findCryptoAssetUnit,
  toCryptoAsset,
  type CryptoAssetsPort,
} from "@features/flow-settings-asset-management";
import { useDispatch, useSelector, useStore } from "LLD/hooks/redux";
import { setCurrencySettings } from "~/renderer/actions/settings";
import type { State } from "~/renderer/reducers";
import { cryptoCurrenciesSelector } from "~/renderer/reducers/accounts";
import {
  currencySettingsDefaults,
  currencySettingsForCurrencySelector,
  currencySettingsLocaleSelector,
  type CurrencySettings,
} from "~/renderer/reducers/settings";

// Reads the store at save time, so a confirmations change followed by a unit change keeps both.
export function useCryptoAssetsSettings(): CryptoAssetsPort {
  const dispatch = useDispatch();
  const store = useStore<State>();
  const currencies = useSelector(cryptoCurrenciesSelector);
  const currenciesSettings = useSelector(selectCurrenciesSettings);

  const assets = useMemo(
    () =>
      currencies.map(currency =>
        toCryptoAsset(
          currency,
          currencySettingsLocaleSelector({ currenciesSettings }, currency),
          currencySettingsDefaults(currency).confirmationsNb,
        ),
      ),
    [currencies, currenciesSettings],
  );

  const updateCurrencySettings = useCallback(
    (
      assetId: string,
      change: (current: CurrencySettings, currency: CryptoCurrency) => Partial<CurrencySettings>,
    ) => {
      const currency = currencies.find(candidate => candidate.id === assetId);
      if (!currency) return;
      const current = currencySettingsForCurrencySelector(store.getState(), currency);
      dispatch(
        setCurrencySettings({
          key: currency.ticker,
          value: { ...current, ...change(current, currency) },
        }),
      );
    },
    [currencies, store, dispatch],
  );

  const setConfirmations = useCallback(
    (assetId: string, value: number) =>
      updateCurrencySettings(assetId, () => ({ confirmationsNb: value })),
    [updateCurrencySettings],
  );

  const setUnit = useCallback(
    (assetId: string, id: string) =>
      updateCurrencySettings(assetId, (current, currency) => ({
        unit: findCryptoAssetUnit(currency, id) ?? current.unit,
      })),
    [updateCurrencySettings],
  );

  return useMemo(
    () => ({ assets, setConfirmations, setUnit }),
    [assets, setConfirmations, setUnit],
  );
}
