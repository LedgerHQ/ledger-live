import React from "react";
import { BottomSheetHeader, Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { OverrideDeviceIntentExecutorHeader } from "@ledgerhq/live-dmk-shared/react";
import type { TimerDemoIntentExtraProps, TimerDemoIntentJobState } from "./types";

export function TimerDemoIntentComponentLWM({
  jobState,
}: {
  jobState: TimerDemoIntentJobState | undefined;
  extraProps: TimerDemoIntentExtraProps;
  onClose: () => void;
}) {
  return (
    <>
      <OverrideDeviceIntentExecutorHeader>
        <BottomSheetHeader title="Timer intent" density="compact" />
      </OverrideDeviceIntentExecutorHeader>
      <Box lx={{ padding: "s16" }}>
        <Text typography="body2" lx={{ color: "base" }}>
          Timer intent —{" "}
          {jobState?.type === "tick" ? `tick ${jobState.count}/${jobState.total}` : "starting…"}
        </Text>
      </Box>
    </>
  );
}
