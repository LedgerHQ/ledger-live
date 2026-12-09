import { connectDeviceIntentDefinition } from "./intentDefinition";
import type { ConnectDeviceIntentPlatformDefinition } from "./types";

export function ConnectDeviceIntentComponent() {
  return null;
}

export const connectDeviceIntentPlatformDefinition: ConnectDeviceIntentPlatformDefinition = {
  ...connectDeviceIntentDefinition,
  component: ConnectDeviceIntentComponent,
};
