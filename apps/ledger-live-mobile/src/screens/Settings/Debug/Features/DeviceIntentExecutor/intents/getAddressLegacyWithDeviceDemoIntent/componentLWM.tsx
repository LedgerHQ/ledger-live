import React from "react";
import { BottomSheetHeader, Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { OverrideDeviceIntentExecutorHeader } from "@ledgerhq/live-dmk-shared/react";
import type {
  GetAddressLegacyWithDeviceDemoIntentExtraProps,
  GetAddressLegacyWithDeviceDemoIntentJobState,
} from "./types";

export function GetAddressLegacyWithDeviceDemoIntentComponentLWM({
  jobState,
}: {
  jobState: GetAddressLegacyWithDeviceDemoIntentJobState | undefined;
  extraProps: GetAddressLegacyWithDeviceDemoIntentExtraProps;
  onClose: () => void;
}) {
  return (
    <>
      <OverrideDeviceIntentExecutorHeader>
        <BottomSheetHeader title="Legacy address intent" density="compact" />
      </OverrideDeviceIntentExecutorHeader>
      <Box lx={{ padding: "s16" }}>
        {jobState?.type === "gotTransport" ? (
          <Text typography="heading4" lx={{ color: "base" }}>
            Got transport (legacy withDevice)
          </Text>
        ) : jobState?.type === "deriving" ? (
          <Text typography="heading4" lx={{ color: "base" }}>
            Deriving address (legacy withDevice)…
          </Text>
        ) : jobState?.type === "completed" ? (
          <>
            <Text typography="body2" lx={{ color: "success", marginBottom: "s8" }}>
              Address derived (legacy withDevice)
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
            Failed (legacy withDevice):{" "}
            {jobState.error instanceof Error ? jobState.error.message : String(jobState.error)}
          </Text>
        ) : null}
      </Box>
    </>
  );
}
