import { useCallback } from "react";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useNavigate } from "react-router";
import { useFeature } from "@features/platform-feature-flags";
import type { NavigateToPostOnboardingHubOptions } from "@ledgerhq/live-common/postOnboarding/PostOnboardingProvider";
import { setHasRedirectedToPostOnboarding } from "~/renderer/actions/settings";
import { isRecoverDisplayed } from "@ledgerhq/live-common/recover/isRecoverDisplayed";
import { useUpsellPath } from "@ledgerhq/live-common/hooks/recoverFeatureFlag";
import { usePostOnboardingHubState } from "@ledgerhq/live-common/postOnboarding/hooks/index";
import {
  hasBeenRedirectedToPostOnboardingSelector,
  hasBeenUpsoldRecoverSelector,
} from "~/renderer/reducers/settings";
import useFinishOnboardingDialog from "LLD/features/FinishOnboarding/FinishOnboardingDialog/hooks/useFinishOnboardingDialog";

export function useNavigateToPostOnboardingHubCallback() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const hasBeenRedirectedToPostOnboarding = useSelector(hasBeenRedirectedToPostOnboardingSelector);
  const hasBeenUpsoldRecover = useSelector(hasBeenUpsoldRecoverSelector);
  const onboardingWidgetFeature = useFeature("onboardingWidget");
  const shouldDisplayFinishOnboardingWidget = onboardingWidgetFeature?.enabled ?? false;
  const { handleOpen: openFinishOnboardingDialog } = useFinishOnboardingDialog();
  const { deviceModelId } = usePostOnboardingHubState();
  const recoverServices = useFeature("protectServicesDesktop");
  const upsellPath = useUpsellPath(recoverServices);
  const protectId = recoverServices?.params?.protectId ?? "protect-prod";

  return useCallback(
    (resetNavigationStack?: boolean, options?: NavigateToPostOnboardingHubOptions) => {
      const shouldNavigateToRecoverLanding =
        isRecoverDisplayed(recoverServices, deviceModelId ?? undefined) &&
        !!upsellPath &&
        !hasBeenUpsoldRecover;

      if (shouldDisplayFinishOnboardingWidget) {
        if (options?.isAutomaticRedirect) {
          navigate("/", { replace: true });
          dispatch(setHasRedirectedToPostOnboarding(true));
          return;
        }
        const replace = resetNavigationStack ?? true;
        if (shouldNavigateToRecoverLanding) {
          navigate(`/recover/${protectId}?redirectTo=upsell&source=lld-post-onboarding-banner`, {
            replace,
          });
        } else {
          navigate("/", { replace: true });
        }
        if (!hasBeenRedirectedToPostOnboarding) {
          openFinishOnboardingDialog();
        }
        return;
      }
      navigate("/post-onboarding", { replace: !!resetNavigationStack });
    },
    [
      deviceModelId,
      dispatch,
      hasBeenRedirectedToPostOnboarding,
      hasBeenUpsoldRecover,
      navigate,
      openFinishOnboardingDialog,
      protectId,
      recoverServices,
      shouldDisplayFinishOnboardingWidget,
      upsellPath,
    ],
  );
}
