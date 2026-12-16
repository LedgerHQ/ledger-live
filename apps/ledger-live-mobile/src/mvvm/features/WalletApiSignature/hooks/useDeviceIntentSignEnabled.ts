import { useMemo } from "react";
import { useFeature } from "@features/platform-feature-flags";
import {
  useWalletApiSignAssignment,
  useWalletApiSignEnabled,
  type DeviceIntentSignAssignment,
} from "@features/platform-wallet-api-sign";

export type { DeviceIntentSignAssignment };

export function useDeviceIntentSignAssignment(manifestId: string): DeviceIntentSignAssignment {
  return useWalletApiSignAssignment("llmWalletApiDeviceIntentSign", manifestId);
}

export function useDeviceIntentSignEnabled(manifestId: string): boolean {
  return useWalletApiSignEnabled("llmWalletApiDeviceIntentSign", manifestId);
}

export function useDeviceIntentFeeSelectionEnabled(manifestId: string): boolean {
  const { active } = useDeviceIntentSignAssignment(manifestId);
  const deviceIntentSignFlag = useFeature("llmWalletApiDeviceIntentSign");
  const feeSelectionManifestIds = useMemo(
    () => new Set(deviceIntentSignFlag?.params?.feeSelectionManifestIds ?? []),
    [deviceIntentSignFlag?.params?.feeSelectionManifestIds],
  );
  return active && feeSelectionManifestIds.has(manifestId);
}
