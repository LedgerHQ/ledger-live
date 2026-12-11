import React from "react";
import { DeviceStatus } from "@features/flow-device-status";
import { useActiveDeviceStore } from "LLM/components/ActiveDevice";
import { DeviceIntentTrackingProvider } from "LLM/components/DeviceIntentExecutor/utils/DeviceIntentTrackingContext";
import { useDeviceStatusEntryViewModel } from "./useDeviceStatusEntryViewModel";

function DeviceStatusEntryContainer() {
  return <DeviceStatus {...useDeviceStatusEntryViewModel()} />;
}

/** The device avatar of the top bar and its status sheet, behind `lwmDeviceStatus`. */
export function DeviceStatusEntry() {
  const store = useActiveDeviceStore();
  if (!store) return null;
  return (
    <DeviceIntentTrackingProvider value={{ sourceFlow: "device_status" }}>
      <DeviceStatusEntryContainer />
    </DeviceIntentTrackingProvider>
  );
}
