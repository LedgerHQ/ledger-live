import {
  trustchainSessionIntentDefinition,
  type TrustchainSessionIntentPlatformDefinition,
} from "@features/platform-intent-wallet-sync";
import { createTrustchainSessionComponentLWM } from "./componentLWM";
import type { TrustchainSessionActivityStore } from "./sessionActivity";

export function createTrustchainSessionIntentLWMDefinition(
  activity: TrustchainSessionActivityStore,
): TrustchainSessionIntentPlatformDefinition {
  return {
    ...trustchainSessionIntentDefinition,
    component: createTrustchainSessionComponentLWM(activity),
  };
}
