import React from "react";
import { BottomSheetHeader, Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { OverrideDeviceIntentExecutorHeader } from "@ledgerhq/live-dmk-shared/react";
import type { UninstallAppDemoIntentExtraProps, UninstallAppDemoIntentJobState } from "./types";

export function UninstallAppDemoIntentComponentLWM({
  jobState,
  extraProps,
}: {
  jobState: UninstallAppDemoIntentJobState | undefined;
  extraProps: UninstallAppDemoIntentExtraProps;
  onClose: () => void;
}) {
  return (
    <>
      <OverrideDeviceIntentExecutorHeader>
        <BottomSheetHeader title={`Uninstall ${extraProps.appName} intent`} density="compact" />
      </OverrideDeviceIntentExecutorHeader>
      <Box lx={{ padding: "s16", alignItems: "center" }}>
        {jobState?.type === "promptUninstall" ? (
          <>
            <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
              Uninstall {extraProps.appName}?
            </Text>
            <Box lx={{ flexDirection: "row", gap: "s12" }}>
              <Button size="sm" appearance="base" onPress={jobState.confirm}>
                Start
              </Button>
              <Button size="sm" appearance="gray" onPress={jobState.skip}>
                Skip
              </Button>
            </Box>
          </>
        ) : jobState?.type === "uninstalling" ? (
          <>
            <Text typography="heading4" lx={{ color: "base", marginBottom: "s16" }}>
              Uninstalling {extraProps.appName}…
            </Text>
            {jobState.userInteraction && (
              <Text typography="body3" lx={{ color: "muted", marginBottom: "s4" }}>
                User interaction: {jobState.userInteraction}
              </Text>
            )}
          </>
        ) : jobState?.type === "uninstallSuccess" ? (
          <Text typography="body2" lx={{ color: "success" }}>
            {extraProps.appName} uninstalled successfully
          </Text>
        ) : jobState?.type === "uninstallFailed" ? (
          <Text typography="body2" lx={{ color: "error" }}>
            Failed to uninstall {extraProps.appName}:{" "}
            {jobState.error instanceof Error ? jobState.error.message : String(jobState.error)}
          </Text>
        ) : null}
      </Box>
    </>
  );
}
