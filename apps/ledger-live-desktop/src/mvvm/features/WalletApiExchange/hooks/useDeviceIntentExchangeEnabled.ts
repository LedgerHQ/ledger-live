import { useFeature } from "@features/platform-feature-flags";
import type { Features } from "@shared/feature-flags";

export type DeviceIntentExchangeAssignment = {
  enabled: boolean;
  variantId: string | undefined;
  active: boolean;
};

function getExchangeAssignment(
  flag: Features["lldWalletApiDeviceIntentExchange"] | null,
  manifestId: string,
): DeviceIntentExchangeAssignment {
  const enabled = flag?.enabled ?? false;
  const enabledManifestIds = flag?.params?.enabledManifestIds ?? [];

  return {
    enabled,
    variantId: flag?.params?.variantId,
    active: enabled && enabledManifestIds.some(id => id === "*" || id === manifestId),
  };
}

export function useDeviceIntentExchangeAssignment(
  manifestId: string,
): DeviceIntentExchangeAssignment {
  const flag = useFeature("lldWalletApiDeviceIntentExchange");
  return getExchangeAssignment(flag, manifestId);
}

export function useDeviceIntentExchangeEnabled(manifestId: string): boolean {
  return useDeviceIntentExchangeAssignment(manifestId).active;
}
