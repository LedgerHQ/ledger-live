import {
  SETTINGS_TRACKING_PAGES,
  trackSettingChanged,
  type SettingsRowSelectOption,
} from "@features/flow-settings";

export type GeneralTrackedSetting = "theme" | "language" | "date format" | "region" | "currency";

type TrackedSelect = Readonly<{
  value: string;
  options: readonly SettingsRowSelectOption[];
  onSelect: (value: string) => void;
}>;

/** Sends `setting_changed` for a value the row offers, then stores it. */
export function withSettingChangedEvent(
  setting: GeneralTrackedSetting,
  { value: previousValue, options, onSelect }: TrackedSelect,
): (value: string) => void {
  return value => {
    if (options.some(option => option.value === value)) {
      trackSettingChanged({ setting, value, previousValue, page: SETTINGS_TRACKING_PAGES.general });
    }
    onSelect(value);
  };
}
