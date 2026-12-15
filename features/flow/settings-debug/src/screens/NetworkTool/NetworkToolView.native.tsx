import React from "react";
import { Banner, Box, Text } from "@ledgerhq/lumen-ui-rnative";
import type { NetworkCheckStatus } from "./NetworkTool.types";
import type { useNetworkToolViewModel } from "./useNetworkToolViewModel";

const STATUS_COLOR = {
  success: "success",
  error: "error",
  loading: "mutedStrong",
} as const satisfies Record<NetworkCheckStatus, string>;

export function NetworkToolView({
  description,
  checks,
}: Readonly<ReturnType<typeof useNetworkToolViewModel>>) {
  return (
    <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
      <Banner appearance="info" title={description} />
      {checks.map(({ title, status }) => (
        <Box key={title} accessible lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
          <Box
            lx={{
              width: "s8",
              height: "s8",
              borderRadius: "full",
              backgroundColor: STATUS_COLOR[status],
            }}
          />
          <Text typography="body2" lx={{ color: "base", flex: 1 }}>
            {title}
          </Text>
        </Box>
      ))}
    </Box>
  );
}
