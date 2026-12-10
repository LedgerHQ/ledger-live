import {
  trustchainSessionIntentDefinition,
  type TrustchainSessionIntentPlatformDefinition,
} from "@features/platform-intent-wallet-sync";
import { TrustchainSessionComponentLWM } from "./componentLWM";

export const trustchainSessionIntentLWMDefinition: TrustchainSessionIntentPlatformDefinition = {
  ...trustchainSessionIntentDefinition,
  component: TrustchainSessionComponentLWM,
};
