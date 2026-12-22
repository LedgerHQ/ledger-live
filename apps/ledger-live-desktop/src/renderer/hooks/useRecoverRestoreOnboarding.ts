import { useEffect, useState } from "react";
import { useMatch } from "react-router";
import { filter, merge, take } from "rxjs";
import { userIdSelector } from "@domain/entity-client-identity";
import { observeStoreWrites } from "~/renderer/store";
import { useFeature } from "@features/platform-feature-flags";
import { saveSettings } from "~/renderer/actions/settings";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { isLocked as isLockedSelector } from "~/renderer/reducers/application";
import { hasCompletedOnboardingSelector } from "~/renderer/reducers/settings";

const RESTORE_STATUS_PREFIX = "ONBOARDED_VIA_RECOVER_RESTORE_USER";

export function useRecoverRestoreOnboarding(): boolean {
  const appId = useMatch("/recover/:appId")?.params.appId;
  const dispatch = useDispatch();
  const isLocked = useSelector(isLockedSelector);
  const recoverServices = useFeature("protectServicesDesktop");
  const recoverStoreId = recoverServices?.params?.protectId || "protect-prod";
  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);
  const userId = useSelector(userIdSelector);
  const [player, setPlayer] = useState({ appId, standalone: !hasCompletedOnboarding });

  if (player.appId !== appId) {
    setPlayer({ appId, standalone: !hasCompletedOnboarding });
  }

  useEffect(() => {
    if (isLocked || hasCompletedOnboarding || appId !== recoverStoreId) return;

    const id = userId.exportUserIdForRecover();
    const recoverStatus = observeStoreWrites(`${RESTORE_STATUS_PREFIX}__${id}`, recoverStoreId);
    const legacyStatus = observeStoreWrites(`${RESTORE_STATUS_PREFIX}_${id}`, recoverStoreId);
    const subscription = merge(recoverStatus, legacyStatus)
      .pipe(
        filter(status => status === "true"),
        take(1),
      )
      .subscribe(() => dispatch(saveSettings({ hasCompletedOnboarding: true })));
    return () => subscription.unsubscribe();
  }, [appId, dispatch, hasCompletedOnboarding, isLocked, recoverStoreId, userId]);

  return !!appId && player.standalone;
}
