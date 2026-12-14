import { useCallback } from "react";
import { useFeature } from "@features/platform-feature-flags";
import { removePostOnboardingActionCompleted } from "@ledgerhq/live-common/postOnboarding/actions";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import {
  selectRecoverStateByProtectId,
  setDisplayBanner,
  setRecoverState,
} from "~/renderer/reducers/recoverState";
import { setStoreValue } from "~/renderer/store";
import type { LedgerRecoverSubscriptionStateEnum } from "~/types/recoverSubscriptionState";

/** The local Ledger Recover subscription state, and a setter that also shows the banner and the hub's Recover action again. */
export function useRecoverSubscriptionState() {
  const dispatch = useDispatch();
  const recoverServices = useFeature("protectServicesDesktop");
  const protectId = recoverServices?.params?.protectId ?? "protect-prod";
  const { subscriptionState } = useSelector(selectRecoverStateByProtectId(protectId));

  const setSubscriptionState = useCallback(
    (next: LedgerRecoverSubscriptionStateEnum) => {
      Promise.all([
        setStoreValue("SUBSCRIPTION_STATE", String(next), protectId),
        setStoreValue("DISPLAY_BANNER", "true", protectId),
      ]).catch(() => {
        // Banner persistence is best-effort; Redux still reflects the new state for this session.
      });
      dispatch(setDisplayBanner({ protectId, displayBanner: true }));
      dispatch(setRecoverState({ protectId, subscriptionState: next }));
      dispatch(removePostOnboardingActionCompleted({ actionId: PostOnboardingActionId.recover }));
    },
    [dispatch, protectId],
  );

  return { subscriptionState, setSubscriptionState };
}
