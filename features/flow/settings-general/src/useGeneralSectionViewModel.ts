import { useCallback, useMemo } from "react";
import {
  SETTINGS_TRACKING_PAGES,
  trackSettingsButton,
  type SettingsRowSelectOption,
  type SettingsTheme,
} from "@features/flow-settings";
import { useGeneralSectionLabels, type GeneralSectionLabels } from "./copy/useGeneralSectionLabels";
import { withSettingChangedEvent, type GeneralTrackedSetting } from "./logic/settingChangedEvent";
import { useGeneralSettingsPort } from "./useGeneralSettingsPort";

const THEMES: readonly SettingsTheme[] = ["system", "light", "dark"];
const THEME_VALUES: ReadonlySet<string> = new Set(THEMES);

function isTheme(value: string): value is SettingsTheme {
  return THEME_VALUES.has(value);
}

type SelectRow = Readonly<{
  value: string;
  options: readonly SettingsRowSelectOption[];
  onSelect: (value: string) => void;
}>;

export type GeneralSectionViewModel = Readonly<{
  labels: GeneralSectionLabels;
  ledgerSync: Readonly<{ actionLabel: string; onOpen: () => void }>;
  theme: SelectRow;
  language: SelectRow;
  currency: SelectRow;
}>;

function trackedSelect(
  setting: GeneralTrackedSetting,
  value: string,
  options: readonly SettingsRowSelectOption[],
  store: (value: string) => void,
): SelectRow {
  return {
    value,
    options,
    onSelect: withSettingChangedEvent(setting, { value, options, onSelect: store }),
  };
}

/** The rows of the General section, read from and written to the app's settings port. */
export function useGeneralSectionViewModel(): GeneralSectionViewModel {
  const labels = useGeneralSectionLabels();
  const { values, setValue, languages, currencies, ledgerSync } = useGeneralSettingsPort();
  const { theme, language, currency } = values;

  const themeOptions = useMemo(
    () => THEMES.map(value => ({ value, label: labels.theme.options[value] })),
    [labels],
  );
  const currencyOptions = useMemo(
    () => currencies.map(choice => ({ ...choice, shortLabel: choice.value })),
    [currencies],
  );

  const onSelectTheme = useCallback(
    (value: string) => {
      if (isTheme(value)) setValue({ key: "theme", value });
    },
    [setValue],
  );
  const onSelectLanguage = useCallback(
    (value: string) => setValue({ key: "language", value }),
    [setValue],
  );
  const onSelectCurrency = useCallback(
    (value: string) => setValue({ key: "currency", value }),
    [setValue],
  );
  const openLedgerSync = ledgerSync.open;
  const onOpenLedgerSync = useCallback(() => {
    trackSettingsButton({ button: "ledger sync", page: SETTINGS_TRACKING_PAGES.general });
    openLedgerSync();
  }, [openLedgerSync]);

  return {
    labels,
    ledgerSync: {
      actionLabel: ledgerSync.isActive ? labels.ledgerSync.manage : labels.ledgerSync.activate,
      onOpen: onOpenLedgerSync,
    },
    theme: trackedSelect("theme", theme, themeOptions, onSelectTheme),
    language: trackedSelect("language", language, languages, onSelectLanguage),
    currency: trackedSelect("currency", currency, currencyOptions, onSelectCurrency),
  };
}
