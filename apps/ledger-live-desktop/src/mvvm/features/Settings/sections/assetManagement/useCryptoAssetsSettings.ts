import { useCallback, useMemo } from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { Unit } from "@domain/entity-currency-unit";
import type { CryptoAsset, CryptoAssetsPort } from "@features/flow-settings-asset-management";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { setCurrencySettings } from "~/renderer/actions/settings";
import type { State } from "~/renderer/reducers";
import { cryptoCurrenciesSelector } from "~/renderer/reducers/accounts";
import {
  currencySettingsDefaults,
  currencySettingsLocaleSelector,
  type CurrencySettings,
  type SettingsState,
} from "~/renderer/reducers/settings";

/** The unit id the section works with: its magnitude, the key the legacy unit select uses. */
const unitId = (unit: Unit): string => String(unit.magnitude);

const settingsSelector = (state: State): SettingsState => state.settings;

function toCryptoAsset(currency: CryptoCurrency, settings: CurrencySettings): CryptoAsset {
  const { confirmationsNb } = currencySettingsDefaults(currency);
  return {
    id: currency.id,
    name: currency.name,
    ticker: currency.ticker,
    ...(confirmationsNb
      ? {
          confirmations: {
            value: settings.confirmationsNb,
            min: confirmationsNb.min,
            max: confirmationsNb.max,
          },
        }
      : {}),
    units: currency.units.map(unit => ({ id: unitId(unit), code: unit.code })),
    unitId: unitId(settings.unit),
  };
}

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
        toCryptoAsset(currency, currencySettingsLocaleSelector(settings, currency)),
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
        unit: currency.units.find(unit => unitId(unit) === id) ?? current.unit,
      })),
    [updateCurrencySettings],
  );

  return useMemo(
    () => ({ assets, setConfirmations, setUnit }),
    [assets, setConfirmations, setUnit],
  );
}
