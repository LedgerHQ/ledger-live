import React, { useCallback } from "react";
import { useTranslation } from "@shared/i18n";
import { SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import type { SourceFilter } from "../AnalyticsConsoleView.types";

const SOURCE_FILTER_IDS: readonly SourceFilter[] = ["all", "app", "wallet-apps"];
const SOURCE_FILTER_SET = new Set<string>(SOURCE_FILTER_IDS);

type SourceFilterBarProps = Readonly<{
  value: SourceFilter;
  onChange: (filter: SourceFilter) => void;
}>;

export function SourceFilterBar({ value, onChange }: SourceFilterBarProps) {
  const { t } = useTranslation();

  const handleChange = useCallback(
    (next: string) => {
      if (SOURCE_FILTER_SET.has(next)) {
        onChange(next as SourceFilter);
      }
    },
    [onChange],
  );

  return (
    <SegmentedControl
      selectedValue={value}
      onSelectedChange={handleChange}
      tabLayout="fixed"
      aria-label={t("settings.debug.analyticsConsole.sourceFilterAriaLabel")}
      className="w-full"
    >
      <SegmentedControlButton value="all">
        {t("settings.debug.analyticsConsole.sources.all")}
      </SegmentedControlButton>
      <SegmentedControlButton value="app">
        {t("settings.debug.analyticsConsole.sources.wallet")}
      </SegmentedControlButton>
      <SegmentedControlButton value="wallet-apps">
        {t("settings.debug.analyticsConsole.sources.walletApps")}
      </SegmentedControlButton>
    </SegmentedControl>
  );
}
