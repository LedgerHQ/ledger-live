import React from "react";
import { Box, Divider, Text } from "@ledgerhq/lumen-ui-rnative";
import type { usePerformanceToolViewModel } from "./usePerformanceToolViewModel";

export function PerformanceToolView({
  title,
  duration,
  description,
  events,
}: ReturnType<typeof usePerformanceToolViewModel>) {
  return (
    <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
      <Box lx={{ gap: "s8" }} accessible>
        <Text typography="body2SemiBold" lx={{ color: "muted" }}>
          {title}
        </Text>
        <Text typography="heading2SemiBold" lx={{ color: "base" }}>
          {duration}
        </Text>
        <Text typography="body2" lx={{ color: "muted" }}>
          {description}
        </Text>
      </Box>
      {events.map(({ event, label, duration }) => (
        <Box key={event} lx={{ gap: "s16" }}>
          <Divider />
          <Box accessible lx={{ flexDirection: "row", alignItems: "center", gap: "s12" }}>
            <Text typography="body2" lx={{ flex: 1, color: "base" }}>
              {label}
            </Text>
            <Text typography="body2SemiBold" lx={{ color: "base" }}>
              {duration}
            </Text>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
