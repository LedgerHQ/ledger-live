import React from "react";
import { ScrollView } from "react-native";
import { useTranslation } from "@shared/i18n";
import { Box, LinearGradient } from "@ledgerhq/lumen-ui-rnative";
import { Chart5, Search } from "@ledgerhq/lumen-ui-rnative/symbols";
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
      <Box lx={{ flex: 1, alignItems: "center", justifyContent: "center", padding: "s24" }}>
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
      </Box>
    );
  }

  const latestTimestamp = items.at(-1)?.date.getTime() ?? 0;

  return (
    <Box lx={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }}>
        <Box
          lx={{ flexDirection: "column-reverse", gap: "s6", padding: "s8", paddingBottom: "s48" }}
        >
          {items.map(item => {
            const isLast = Math.abs(item.date.getTime() - latestTimestamp) < 1000;
            return (
              <Event key={item.id} {...item} showExtraProps={showExtraProps} isLast={isLast} />
            );
          })}
        </Box>
      </ScrollView>
      <Box
        pointerEvents="none"
        lx={{ position: "absolute", left: "s0", right: "s0", bottom: "s0", height: "s48" }}
      >
        <LinearGradient
          stops={[
            { color: "canvasSheet", offset: 0, opacity: 0 },
            { color: "canvasSheet", offset: 1, opacity: 1 },
          ]}
          lx={{ flex: 1 }}
        />
      </Box>
    </Box>
  );
}
