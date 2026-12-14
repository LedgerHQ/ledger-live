import type { Feature, Features } from "@shared/feature-flags";

type WalletApiDeviceIntentSignFlag =
  | Feature<Features["lwdWalletApiDeviceIntentSign"]["params"]>
  | null
  | undefined;

export function getWalletApiDeviceIntentSignAttributes(flag: WalletApiDeviceIntentSignFlag): {
  lwdWalletApiDeviceIntentSignEnabled: boolean;
  lwdWalletApiDeviceIntentSignVariant: string | undefined;
} {
  return {
    lwdWalletApiDeviceIntentSignEnabled: flag?.enabled ?? false,
    lwdWalletApiDeviceIntentSignVariant: flag?.params?.variantId,
  };
}
