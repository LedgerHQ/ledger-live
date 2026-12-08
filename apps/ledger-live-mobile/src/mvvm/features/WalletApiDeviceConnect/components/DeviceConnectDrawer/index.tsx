import React, { memo } from "react";
import { StyleSheet, View } from "react-native";
import { DeviceIntentExecutor } from "LLM/components/DeviceIntentExecutor";
import { useDeviceConnectDrawerViewModel } from "./useDeviceConnectDrawerViewModel";
import type { DeviceConnectDrawerProps } from "./types";

export type { DeviceConnectDrawerProps, DeviceConnectRequest } from "./types";

function DeviceConnectDrawerComponent({ request, onClose }: DeviceConnectDrawerProps) {
  const {
    sourceFlow,
    analyticsProperties,
    deviceConnectionParams,
    deviceInitializationInput,
    intent,
    onUserCancel,
    onIntentJobComplete,
  } = useDeviceConnectDrawerViewModel({ request, onClose });

  if (!deviceInitializationInput) {
    return null;
  }

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
      testID="wallet-api-device-connect-step"
    >
      <DeviceIntentExecutor
        enabled
        sourceFlow={sourceFlow}
        analyticsProperties={analyticsProperties}
        deviceConnectionParams={deviceConnectionParams}
        deviceInitializationInput={deviceInitializationInput}
        intent={intent}
        intentComponentExtraProps={undefined}
        onIntentJobComplete={onIntentJobComplete}
        cancelIntentRequestId={undefined}
        onUserCancel={onUserCancel}
      />
    </View>
  );
}

export const DeviceConnectDrawer = memo(DeviceConnectDrawerComponent);
export default DeviceConnectDrawer;
