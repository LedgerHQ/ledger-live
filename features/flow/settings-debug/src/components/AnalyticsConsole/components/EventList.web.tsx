import React from "react";
import { useTranslation } from "@shared/i18n";
import { Chart5, Search } from "@ledgerhq/lumen-ui-react/symbols";
import { InfoState } from "@shared/ui-info-state";
import type { LoggableEventRenderable } from "../AnalyticsConsoleView.types";
import { Event } from "./Event";

type EventListProps = Readonly<{
  items: LoggableEventRenderable[];
  totalCount: number;
  showExtraProps: boolean;
}>;

export function EventList({ items, totalCount, showExtraProps }: EventListProps) {
  const { t } = useTranslation();

  if (items.length === 0) {
    const hasFilters = totalCount > 0;
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center px-16 py-24">
        <InfoState
          preset="spot"
          size="hug"
          spotProps={{ icon: hasFilters ? Search : Chart5, size: 48 }}
          title={
            hasFilters
              ? t("settings.debug.analyticsConsole.empty.noMatchingTitle")
              : t("settings.debug.analyticsConsole.empty.noEventsTitle")
          }
          description={
            hasFilters ? undefined : t("settings.debug.analyticsConsole.empty.noEventsDescription")
          }
        />
      </div>
    );
  }

  const latestTimestamp = items.at(-1)?.date.getTime() ?? 0;

  return (
    <div className="scrollbar-custom min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
      <div className="flex flex-col-reverse gap-6 p-8">
        {items.map(item => {
          const isLast = Math.abs(item.date.getTime() - latestTimestamp) < 1000;
          return (
            <div className="flex shrink" key={item.id}>
              <Event {...item} showExtraProps={showExtraProps} isLast={isLast} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
