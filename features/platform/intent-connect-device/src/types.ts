import type {
  Intent,
  IntentDefinition,
  IntentPlatformDefinition,
} from "@features/platform-device-intent";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";

export type ConnectDeviceIntentResult = Readonly<{
  device: Readonly<{
    deviceId: string;
    deviceName: string;
    modelId: DeviceModelId;
    wired: boolean;
  }>;
  appAndVersion: Readonly<{
    name: string;
    version: string;
    flags: number;
  }>;
}>;

export type ConnectDeviceIntentJobState = Readonly<{
  type: "connected";
  result: ConnectDeviceIntentResult;
}>;

export type ConnectDeviceIntentDefinition = IntentDefinition<
  ConnectDeviceIntentJobState,
  undefined,
  ConnectDeviceIntentResult
>;

export type ConnectDeviceIntentPlatformDefinition<ExtraProps = undefined> =
  IntentPlatformDefinition<
    ConnectDeviceIntentJobState,
    undefined,
    ExtraProps,
    ConnectDeviceIntentResult
  >;

export type ConnectDeviceIntent<ExtraProps = undefined> = Intent<
  ConnectDeviceIntentJobState,
  undefined,
  ExtraProps,
  ConnectDeviceIntentResult
>;
