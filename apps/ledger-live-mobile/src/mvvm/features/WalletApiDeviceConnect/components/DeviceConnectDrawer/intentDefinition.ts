import {
  connectDeviceIntentDefinition,
  type ConnectDeviceIntentPlatformDefinition,
} from "@ledgerhq/live-common/intents/connectDeviceIntent";
import { ConnectDeviceIntentComponent } from "./component";

export const connectDeviceIntentPlatformDefinition: ConnectDeviceIntentPlatformDefinition = {
  ...connectDeviceIntentDefinition,
  component: ConnectDeviceIntentComponent,
};
