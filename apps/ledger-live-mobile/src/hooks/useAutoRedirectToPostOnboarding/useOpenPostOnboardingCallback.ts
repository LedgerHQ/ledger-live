import { useStartPostOnboardingCallback } from "@ledgerhq/live-common/postOnboarding/hooks/useStartPostOnboardingCallback";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { useCallback } from "react";
import { getStoreValue } from "~/store";
import {
  LedgerRecoverSubscriptionStateEnum,
  LedgerRecoverSubscriptionStateInProgressEnum,
} from "~/types/recoverSubscriptionState";
import { useFeature } from "@features/platform-feature-flags";

const checkCanShow = async (protectId: string) => {
  try {
    const recoverSubscriptionState: LedgerRecoverSubscriptionStateEnum | undefined =
      await getStoreValue("SUBSCRIPTION_STATE", protectId);

    return (
      recoverSubscriptionState !== undefined &&
      (Object.values<string>(LedgerRecoverSubscriptionStateInProgressEnum).includes(
        recoverSubscriptionState,
      ) ||
        recoverSubscriptionState === LedgerRecoverSubscriptionStateEnum.BACKUP_DONE)
    );
  } catch {
    return false;
  }
};

/**
 * Returns a callback to open the post onboarding screen
 * */
export function useOpenPostOnboardingCallback() {
  const startPostOnboarding = useStartPostOnboardingCallback();
  const recoverServices = useFeature("protectServicesMobile");
  const protectId = recoverServices?.params?.protectId ?? "protect-prod";

  return useCallback(
    async (deviceModelId: DeviceModelId) => {
      const canShowRecover = await checkCanShow(protectId);
      startPostOnboarding({
        deviceModelId: deviceModelId,
        resetNavigationStack: false,
        canShowRecover,
        isAutomaticRedirect: true,
      });
    },
    [startPostOnboarding, protectId],
  );
}
