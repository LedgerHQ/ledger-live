import React from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { BootloaderDiscovered } from "@features/flow-device-os-update/web";
import { useBootloaderRecoveryEntryViewModel } from "./useBootloaderRecoveryEntryViewModel";

/** Tells the user the device is in bootloader mode, and asks the Manager to repair it. */
export function BootloaderRecoveryEntry({ device }: Readonly<{ device: Device }>) {
  return <BootloaderDiscovered {...useBootloaderRecoveryEntryViewModel(device)} />;
}
