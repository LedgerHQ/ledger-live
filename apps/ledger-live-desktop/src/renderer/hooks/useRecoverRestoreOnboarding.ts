import { useCallback, useEffect } from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import { getStoreValue } from "~/renderer/store";
import { useFeature } from "@features/platform-feature-flags";
import { saveSettings } from "~/renderer/actions/settings";
import { useDispatch, useSelector } from "LLD/hooks/redux";

import { useLocation } from "react-router";
import { isLocked as isLockedSelector } from "~/renderer/reducers/application";
import { hasCompletedOnboardingSelector } from "~/renderer/reducers/settings";
import { SeedPathStatus } from "LLD/features/Onboarding/screens/SyncOnboardingCompanion/types";

const ONBOARDED_VIA_RECOVER_RESTORE_USER_PREFIX = "ONBOARDED_VIA_RECOVER_RESTORE_USER_";

export const useRecoverRestoreOnboarding = (seedPathStatus?: SeedPathStatus) => {
  const { pathname } = useLocation();
  const dispatch = useDispatch();
  const isLocked = useSelector(isLockedSelector);
  const recoverServices = useFeature("protectServicesDesktop");
  const recoverStoreId = recoverServices?.params?.protectId ?? "";
  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);
  const userId = useSelector(userIdSelector);

  const confirmRecoverOnboardingStatus = useCallback(() => {
    if (isLocked || hasCompletedOnboarding) return;

    const id = userId.exportUserIdForRecover();
    const status = getStoreValue<string>(
      `${ONBOARDED_VIA_RECOVER_RESTORE_USER_PREFIX}${id}`,
      recoverStoreId,
    );
    if (status === "true") {
      dispatch(saveSettings({ hasCompletedOnboarding: true }));
    }
  }, [dispatch, hasCompletedOnboarding, isLocked, recoverStoreId, userId]);

  useEffect(() => {
    const userIsOnboardingOrSettingUp =
      pathname.includes("onboarding") || pathname.includes("settings");

    const syncOnboardingFromRestoreStax = seedPathStatus === "recover_seed";

    if (!userIsOnboardingOrSettingUp || syncOnboardingFromRestoreStax) {
      confirmRecoverOnboardingStatus();
    }
  });

  return {
    confirmRecoverOnboardingStatus,
  };
};
