import React from "react";
import { useTranslation } from "@shared/i18n";
import {
  Box,
  Divider,
  IconButton,
  SearchInput,
  Switch,
  Tag,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { Close, Trash } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { SourceFilter } from "../AnalyticsConsoleView.types";
import { SourceFilterBar } from "./SourceFilterBar";

type ConsoleHeaderProps = Readonly<{
  filteredCount: number;
  totalCount: number;
  searchQuery: string;
  sourceFilter: SourceFilter;
  showExtraProps: boolean;
  hideSyncEvents: boolean;
  trackingEnabled?: boolean;
  trackingDisabledReason?: string;
  onSearchChange: (value: string) => void;
  onSourceFilterChange: (filter: SourceFilter) => void;
  onShowExtraPropsChange: (checked: boolean) => void;
  onHideSyncEventsChange: (checked: boolean) => void;
  onClearEvents: () => void;
  onClose: () => void;
}>;

export function ConsoleHeader({
  filteredCount,
  totalCount,
  searchQuery,
  sourceFilter,
  showExtraProps,
  hideSyncEvents,
  trackingEnabled,
  trackingDisabledReason,
  onSearchChange,
  onSourceFilterChange,
  onShowExtraPropsChange,
  onHideSyncEventsChange,
  onClearEvents,
  onClose,
}: ConsoleHeaderProps) {
  const { t } = useTranslation();
  const countLabel =
    filteredCount === totalCount ? String(totalCount) : `${filteredCount}/${totalCount}`;

  const getTrackingStatusLabel = () => {
    if (trackingEnabled) {
      return t("settings.debug.analyticsConsole.trackingStatus.enabled");
    }
    if (trackingDisabledReason) {
      return t("settings.debug.analyticsConsole.trackingStatus.disabledWithReason", {
        reason: trackingDisabledReason,
      });
    }
    return t("settings.debug.analyticsConsole.trackingStatus.disabled");
  };

  return (
    <Box lx={{ gap: "s8", paddingHorizontal: "s12", paddingTop: "s12", paddingBottom: "s8" }}>
      <Box lx={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
          <Text typography="body1SemiBold" lx={{ color: "base" }}>
            {t("settings.debug.analyticsConsole.headerTitle")}
          </Text>
          <Tag size="sm" appearance="gray" label={countLabel} />
        </Box>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
          <IconButton
            appearance="no-background"
            size="xs"
            icon={Trash}
            accessibilityLabel={t("settings.debug.analyticsConsole.clearEvents")}
            disabled={totalCount === 0}
            onPress={onClearEvents}
          />
          <IconButton
            appearance="no-background"
            size="xs"
            icon={Close}
            accessibilityLabel={t("settings.debug.analyticsConsole.closeConsole")}
            onPress={onClose}
          />
        </Box>
      </Box>

      <SearchInput
        testID="analytics-console-search"
        placeholder={t("settings.debug.analyticsConsole.searchPlaceholder")}
        value={searchQuery}
        onChangeText={onSearchChange}
      />

      <SourceFilterBar value={sourceFilter} onChange={onSourceFilterChange} />

      <Box lx={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
          <Switch
            size="sm"
            accessibilityLabel={t("settings.debug.analyticsConsole.extraPropsAriaLabel")}
            checked={showExtraProps}
            onCheckedChange={onShowExtraPropsChange}
          />
          <Text typography="body3" lx={{ color: "muted" }}>
            {t("settings.debug.analyticsConsole.extraProps")}
          </Text>
        </Box>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
          <Switch
            size="sm"
            accessibilityLabel={t("settings.debug.analyticsConsole.hideSyncAriaLabel")}
            checked={hideSyncEvents}
            onCheckedChange={onHideSyncEventsChange}
          />
          <Text typography="body3" lx={{ color: "muted" }}>
            {t("settings.debug.analyticsConsole.hideSync")}
          </Text>
        </Box>
      </Box>

      {trackingEnabled !== undefined ? (
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s6", flexWrap: "wrap" }}>
          <Text typography="body3" lx={{ color: "muted" }}>
            {t("settings.debug.analyticsConsole.trackingStatus.label")}
          </Text>
          <Tag
            size="sm"
            appearance={trackingEnabled ? "success" : "error"}
            label={getTrackingStatusLabel()}
          />
        </Box>
      ) : null}

      <Divider />
    </Box>
  );
}
