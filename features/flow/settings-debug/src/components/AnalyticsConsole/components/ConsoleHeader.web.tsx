import React from "react";
import { useTranslation } from "@shared/i18n";
import {
  Divider,
  IconButton,
  SearchInput,
  Switch,
  Tag,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ledgerhq/lumen-ui-react";
import { Information, Trash } from "@ledgerhq/lumen-ui-react/symbols";
import type { SourceFilter } from "../AnalyticsConsoleView.types";
import { SourceFilterBar } from "./SourceFilterBar";

type ConsoleHeaderProps = Readonly<{
  filteredCount: number;
  totalCount: number;
  searchQuery: string;
  sourceFilter: SourceFilter;
  showExtraProps: boolean;
  hideSyncEvents: boolean;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onSourceFilterChange: (filter: SourceFilter) => void;
  onShowExtraPropsChange: (checked: boolean) => void;
  onHideSyncEventsChange: (checked: boolean) => void;
  onClearEvents: () => void;
}>;

export function ConsoleHeader({
  filteredCount,
  totalCount,
  searchQuery,
  sourceFilter,
  showExtraProps,
  hideSyncEvents,
  onSearchChange,
  onClearSearch,
  onSourceFilterChange,
  onShowExtraPropsChange,
  onHideSyncEventsChange,
  onClearEvents,
}: ConsoleHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="flex shrink-0 flex-col gap-8 px-10 pt-10 pb-8">
      <div className="flex items-center justify-between gap-8">
        <div className="flex items-center gap-6">
          <span className="body-2-semi-bold text-base">
            {t("settings.debug.analyticsConsole.headerTitle")}
          </span>
          <Tag
            size="sm"
            appearance="gray"
            label={
              filteredCount === totalCount ? String(totalCount) : `${filteredCount}/${totalCount}`
            }
          />
        </div>
        <Tooltip>
          <TooltipTrigger
            render={
              <IconButton
                appearance="no-background"
                size="xs"
                icon={Trash}
                aria-label={t("settings.debug.analyticsConsole.clearEvents")}
                disabled={totalCount === 0}
                onClick={onClearEvents}
              />
            }
          />
          <TooltipContent>
            <p>{t("settings.debug.analyticsConsole.clearEvents")}</p>
          </TooltipContent>
        </Tooltip>
      </div>

      <SearchInput
        placeholder={t("settings.debug.analyticsConsole.searchPlaceholder")}
        value={searchQuery}
        onChange={e => onSearchChange(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Escape" && searchQuery) {
            onClearSearch();
          }
        }}
        onClear={onClearSearch}
      />

      <SourceFilterBar value={sourceFilter} onChange={onSourceFilterChange} />

      <div className="flex items-center justify-between gap-8">
        <div className="flex items-center gap-6">
          <Switch
            id="analytics-console-extra-props"
            size="sm"
            aria-label={t("settings.debug.analyticsConsole.extraPropsAriaLabel")}
            selected={showExtraProps}
            onChange={onShowExtraPropsChange}
          />
          <label
            htmlFor="analytics-console-extra-props"
            className="body-4 cursor-pointer text-muted"
          >
            {t("settings.debug.analyticsConsole.extraProps")}
          </label>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-6">
            <Switch
              id="analytics-console-hide-sync"
              size="sm"
              aria-label={t("settings.debug.analyticsConsole.hideSyncAriaLabel")}
              selected={hideSyncEvents}
              onChange={onHideSyncEventsChange}
            />
            <label
              htmlFor="analytics-console-hide-sync"
              className="body-4 cursor-pointer text-muted"
            >
              {t("settings.debug.analyticsConsole.hideSync")}
            </label>
          </div>
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label={t("settings.debug.analyticsConsole.hideSyncInfoAriaLabel")}
                  className="inline-flex cursor-pointer text-muted"
                >
                  <Information size={16} />
                </button>
              }
            />
            <TooltipContent>
              <p>{t("settings.debug.analyticsConsole.hideSyncTooltip")}</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      <Divider />
    </div>
  );
}
