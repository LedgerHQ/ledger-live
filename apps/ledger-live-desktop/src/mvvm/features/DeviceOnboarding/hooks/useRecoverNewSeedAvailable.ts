import { isRecoverDisplayed } from "@ledgerhq/live-common/recover/isRecoverDisplayed";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import { useFeature } from "@features/platform-feature-flags";

export function useRecoverNewSeedAvailable(deviceModelId: DeviceModelId | null): boolean {
  const recoverInOnboarding = useFeature("deviceOnboarding")?.params?.recover ?? true;
  const recoverFeature = useFeature("protectServicesDesktop");

  return recoverInOnboarding && isRecoverDisplayed(recoverFeature, deviceModelId);
}
