import { ConnectDeviceIntentComponent } from "./componentLWM";
import { connectDeviceIntentDefinition } from "./intentDefinition";
import type { ConnectDeviceIntentPlatformDefinition } from "./types";

export const connectDeviceIntentLWMDefinition: ConnectDeviceIntentPlatformDefinition = {
  ...connectDeviceIntentDefinition,
  component: ConnectDeviceIntentComponent,
};
