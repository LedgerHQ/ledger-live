import { useMemo } from "react";
import type { SettingsRowSelectOption } from "@features/flow-settings";
import { useRegionLabels, type RegionLabels } from "../copy/useRegionLabels";
import { getRegionChoices, getRegionLabel } from "../logic/region/regionChoices";
import { withSettingChangedEvent } from "../logic/settingChangedEvent";
import { useGeneralSettingsPort, useRegionSettingsPort } from "../useGeneralSettingsPort";

export type RegionSelectViewModel = Readonly<{
  labels: RegionLabels;
  value: string;
  options: readonly SettingsRowSelectOption[];
  /** Shown while the stored region is not one of the options. */
  placeholder: string;
  onSelect: (value: string) => void;
}>;

/** The Region row, on desktop: regions named in the app language. */
export function useRegionSelectViewModel(): RegionSelectViewModel {
  const labels = useRegionLabels();
  const { language } = useGeneralSettingsPort().values;
  const { values, setValue } = useRegionSettingsPort();

  const options = useMemo(() => getRegionChoices(language), [language]);
  const onSelect = useMemo(
    () =>
      withSettingChangedEvent("region", {
        value: values.region,
        options,
        onSelect: value => setValue({ key: "region", value }),
      }),
    [values.region, options, setValue],
  );

  return {
    labels,
    value: values.region,
    options,
    placeholder: getRegionLabel(values.region, language),
    onSelect,
  };
}
