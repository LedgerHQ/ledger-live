import React from "react";
import { BottomSheetHeader, Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { OverrideDeviceIntentExecutorHeader } from "@ledgerhq/live-dmk-shared/react";
import type {
  GetEthAddressDMKSignerDemoIntentExtraProps,
  GetEthAddressDMKSignerDemoIntentJobState,
} from "./types";

export function GetEthAddressDMKSignerDemoIntentComponentLWM({
  jobState,
}: {
  jobState: GetEthAddressDMKSignerDemoIntentJobState | undefined;
  extraProps: GetEthAddressDMKSignerDemoIntentExtraProps;
  onClose: () => void;
}) {
  return (
    <>
      <OverrideDeviceIntentExecutorHeader>
        <BottomSheetHeader title="DMK signer address intent" density="compact" />
      </OverrideDeviceIntentExecutorHeader>
      <Box lx={{ padding: "s16" }}>
        {jobState?.type === "deriving" ? (
          <>
            <Text typography="heading4" lx={{ color: "base", marginBottom: "s16" }}>
              Deriving ETH address (DMK Signer)…
            </Text>
            <Text typography="body3" lx={{ color: "muted", marginBottom: "s8" }}>
              Status: {jobState.daStatus}
            </Text>
            {jobState.userInteraction && (
              <Text typography="body3" lx={{ color: "muted", marginBottom: "s4" }}>
                User interaction: {jobState.userInteraction}
              </Text>
            )}
          </>
        ) : jobState?.type === "derived" ? (
          <>
            <Text typography="body2" lx={{ color: "success", marginBottom: "s8" }}>
              ETH address derived (DMK Signer)
            </Text>
            <Text
              typography="body3"
              numberOfLines={2}
              style={{ fontFamily: "monospace" }}
              lx={{ color: "muted" }}
            >
              {jobState.address}
            </Text>
          </>
        ) : jobState?.type === "failed" ? (
          <Text typography="body2" lx={{ color: "error" }}>
            Failed (DMK Signer):{" "}
            {jobState.error instanceof Error ? jobState.error.message : String(jobState.error)}
          </Text>
        ) : null}
      </Box>
    </>
  );
}
