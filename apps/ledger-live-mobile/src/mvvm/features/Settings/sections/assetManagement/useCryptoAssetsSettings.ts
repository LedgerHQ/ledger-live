import { useCallback, useMemo } from "react";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { Unit } from "@domain/entity-currency-unit";
import type { CryptoAsset, CryptoAssetsPort } from "@features/flow-settings-asset-management";
import { updateCurrencySettings } from "~/actions/settings";
import { useDispatch, useSelector } from "~/context/hooks";
import { currencySettingsDefaults } from "~/helpers/CurrencySettingsDefaults";
import { cryptoCurrenciesSelector } from "~/reducers/accounts";
import { currencySettingsSelector } from "~/reducers/settings";
import type { State } from "~/reducers/types";

/** The unit id the section works with: its magnitude, unique among the units of a currency. */
const unitId = (unit: Unit): string => String(unit.magnitude);

const settingsSelector = (state: State) => state.settings;

function toCryptoAsset(
  currency: CryptoCurrency,
  settings: ReturnType<typeof currencySettingsSelector>,
): CryptoAsset | null {
  const { confirmationsNb } = currencySettingsDefaults(currency);
  if (!confirmationsNb) return null;
  return {
    id: currency.id,
    name: currency.name,
    ticker: currency.ticker,
    confirmations: {
      value: settings.confirmationsNb,
      min: confirmationsNb.min,
      max: confirmationsNb.max,
    },
    units: currency.units.map(unit => ({ id: unitId(unit), code: unit.code })),
    unitId: unitId(settings.unit),
  };
}

/**
 * The crypto assets of the user's accounts that have a confirmations setting, as the legacy
 * Crypto assets list shows them, with their settings from the legacy store. Changes are saved per
 * ticker, as the legacy currency settings screen does. A unit change also saves the confirmations
 * shown, since the sync reads no default once the ticker has an entry.
 */
export function useCryptoAssetsSettings(): CryptoAssetsPort {
  const dispatch = useDispatch();
  const currencies = useSelector(cryptoCurrenciesSelector);
  const settings = useSelector(settingsSelector);

  const assets = useMemo(
    () =>
      currencies.flatMap(currency => {
        const asset = toCryptoAsset(currency, currencySettingsSelector(settings, { currency }));
        return asset ? [asset] : [];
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
      const unit = currency?.units.find(candidate => unitId(candidate) === id);
      if (!currency || !unit) return;
      const { confirmationsNb } = currencySettingsSelector(settings, { currency });
      dispatch(
        updateCurrencySettings({ ticker: currency.ticker, patch: { unit, confirmationsNb } }),
      );
    },
    [currencies, settings, dispatch],
  );

  return useMemo(
    () => ({ assets, setConfirmations, setUnit }),
    [assets, setConfirmations, setUnit],
  );
}
