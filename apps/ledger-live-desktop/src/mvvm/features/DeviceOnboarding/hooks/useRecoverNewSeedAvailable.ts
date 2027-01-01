import { isRecoverDisplayed } from "@ledgerhq/live-common/recover/isRecoverDisplayed";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import { useFeature } from "@features/platform-feature-flags";
import { useRecoverInOnboarding } from "./useRecoverInOnboarding";

export function useRecoverNewSeedAvailable(deviceModelId: DeviceModelId | null): boolean {
  const recoverInOnboarding = useRecoverInOnboarding();
  const recoverFeature = useFeature("protectServicesDesktop");

  return recoverInOnboarding && isRecoverDisplayed(recoverFeature, deviceModelId);
}
