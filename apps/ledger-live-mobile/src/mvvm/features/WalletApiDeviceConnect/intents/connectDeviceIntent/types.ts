import type {
  Intent,
  IntentDefinition,
  IntentPlatformDefinition,
} from "@features/platform-device-intent";
import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";

export type ConnectDeviceIntentJobState = {
  type: "connected";
  result: AppResult;
};

export type ConnectDeviceIntentDefinition = IntentDefinition<
  ConnectDeviceIntentJobState,
  undefined,
  AppResult
>;

export type ConnectDeviceIntentPlatformDefinition<ExtraProps = undefined> =
  IntentPlatformDefinition<ConnectDeviceIntentJobState, undefined, ExtraProps, AppResult>;

export type ConnectDeviceIntent<ExtraProps = undefined> = Intent<
  ConnectDeviceIntentJobState,
  undefined,
  ExtraProps,
  AppResult
>;
