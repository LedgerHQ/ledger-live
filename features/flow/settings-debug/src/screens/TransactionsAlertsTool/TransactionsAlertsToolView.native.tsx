import React from "react";
import { Banner, Box, Divider, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import type { useTransactionsAlertsToolViewModel } from "./useTransactionsAlertsToolViewModel";

export function TransactionsAlertsToolView({
  info,
  fetchError,
  hasError,
  statuses,
  chainwatchUrl,
  chainwatchBaseUrl,
  supportedChains,
  nothingRegistered,
  chains,
}: Readonly<ReturnType<typeof useTransactionsAlertsToolViewModel>>) {
  return (
    <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
      <Banner appearance="info" title={info} />
      {hasError ? <Banner appearance="error" title={fetchError} /> : null}
      <Box lx={{ alignItems: "flex-start", gap: "s8" }}>
        {statuses.map(({ id, label, appearance }) => (
          <Tag key={id} size="sm" appearance={appearance} label={label} />
        ))}
      </Box>
      <Box lx={{ gap: "s8", alignItems: "flex-start" }}>
        <Text typography="body2SemiBold" lx={{ color: "base" }}>
          {chainwatchUrl}
        </Text>
        {chainwatchBaseUrl ? <Tag size="sm" appearance="gray" label={chainwatchBaseUrl} /> : null}
      </Box>
      <Divider />
      <Text typography="body2SemiBold" lx={{ color: "base" }}>
        {supportedChains}
      </Text>
      {chains.map(({ id, registeredAccount }) => (
        <Box key={id} lx={{ gap: "s8" }}>
          <Text typography="body2SemiBold" lx={{ color: "base" }}>
            {id}
          </Text>
          <Box lx={{ backgroundColor: "muted", padding: "s8", borderRadius: "md" }}>
            <Text typography="body3" selectable lx={{ color: "base" }}>
              {registeredAccount ?? nothingRegistered}
            </Text>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
