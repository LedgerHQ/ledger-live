import React from "react";
import { BottomSheetHeader, Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { OverrideDeviceIntentExecutorHeader } from "@ledgerhq/live-dmk-shared/react";
import type { InitializationEchoIntentJobState } from "./types";

export function InitializationEchoIntentComponentLWM({
  jobState,
}: Readonly<{
  jobState: InitializationEchoIntentJobState | undefined;
  extraProps: Record<string, never>;
  onClose: () => void;
}>) {
  return (
    <>
      <OverrideDeviceIntentExecutorHeader>
        <BottomSheetHeader title="Initialization Echo" density="compact" />
      </OverrideDeviceIntentExecutorHeader>
      <Box lx={{ padding: "s16" }}>
        {jobState?.type === "contextReceived" ? (
          <>
            <Text typography="body3" lx={{ color: "muted", marginBottom: "s8" }}>
              Device context received by the intent job:
            </Text>
            <Text typography="body3" style={{ fontFamily: "monospace" }} lx={{ color: "muted" }}>
              {JSON.stringify(jobState.deviceExtractedContext, null, 2)}
            </Text>
          </>
        ) : (
          <Text typography="body3" lx={{ color: "muted" }}>
            Waiting for initialization to complete...
          </Text>
        )}
      </Box>
    </>
  );
}
