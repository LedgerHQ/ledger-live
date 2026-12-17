import type { DeviceConnectionParams } from "@features/platform-device-intent";
import type { EnsureAppReadyInput } from "@ledgerhq/live-common/device/use-cases/ensureAppReady/types";

export type InitializationInput = EnsureAppReadyInput;

export type DesktopDeviceConnectionParams = DeviceConnectionParams & {
  /** Omit to search for devices. A null ID means the required session is missing. */
  expectedSessionId?: string | null;
};
