import type { Feature, Features } from "@shared/feature-flags";

type WalletApiDeviceIntentSignFlag =
  | Feature<Features["lldWalletApiDeviceIntentSign"]["params"]>
  | null
  | undefined;

export function getWalletApiDeviceIntentSignAttributes(flag: WalletApiDeviceIntentSignFlag): {
  lldWalletApiDeviceIntentSignEnabled: boolean;
  lldWalletApiDeviceIntentSignVariant: string | undefined;
} {
  return {
    lldWalletApiDeviceIntentSignEnabled: flag?.enabled ?? false,
    lldWalletApiDeviceIntentSignVariant: flag?.params?.variantId,
  };
}
