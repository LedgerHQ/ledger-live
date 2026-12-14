import { useCallback, useMemo } from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import {
  findCryptoAssetUnit,
  toCryptoAsset,
  type CryptoAssetsPort,
} from "@features/flow-settings-asset-management";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { setCurrencySettings } from "~/renderer/actions/settings";
import type { SettingsAssetManagementState } from "@domain/entity-settings-asset-management";
import type { State } from "~/renderer/reducers";
import { cryptoCurrenciesSelector } from "~/renderer/reducers/accounts";
import {
  currencySettingsDefaults,
  currencySettingsLocaleSelector,
  type CurrencySettings,
} from "~/renderer/reducers/settings";

const settingsSelector = (state: State): SettingsAssetManagementState =>
  state.settingsAssetManagement;

/**
 * The crypto assets of the user's accounts with their settings from the legacy store. Changes are
 * saved per ticker, merged with the current settings, as the legacy Crypto assets rows do.
 */
export function useCryptoAssetsSettings(): CryptoAssetsPort {
  const dispatch = useDispatch();
  const currencies = useSelector(cryptoCurrenciesSelector);
  const settings = useSelector(settingsSelector);

  const assets = useMemo(
    () =>
      currencies.map(currency =>
        toCryptoAsset(
          currency,
          currencySettingsLocaleSelector(settings, currency),
          currencySettingsDefaults(currency).confirmationsNb,
        ),
      ),
    [currencies, settings],
  );

  const updateCurrencySettings = useCallback(
    (
      assetId: string,
      change: (current: CurrencySettings, currency: CryptoCurrency) => Partial<CurrencySettings>,
    ) => {
      const currency = currencies.find(candidate => candidate.id === assetId);
      if (!currency) return;
      const current = currencySettingsLocaleSelector(settings, currency);
      dispatch(
        setCurrencySettings({
          key: currency.ticker,
          value: { ...current, ...change(current, currency) },
        }),
      );
    },
    [currencies, settings, dispatch],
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
