import { useCallback, useMemo } from "react";
import { useNavigate } from "react-router";
import { useFeature } from "@features/platform-feature-flags";
import { useDispatch } from "LLD/hooks/redux";
import { closeFinishPostOnboarding } from "LLD/features/FinishOnboarding/FinishOnboardingDialog/finishOnboardingDialog";
import { EntryPoint } from "LLD/features/LedgerSyncEntryPoints/types";
import useLedgerSyncEntryPointViewModel from "LLD/features/LedgerSyncEntryPoints/useLedgerSyncEntryPointViewModel";
import { openModalWithReceiveFlow } from "~/renderer/modals/Receive/openReceiveFromLegacyModal";
import { track } from "@shared/analytics";
import { useCompleteActionCallback } from "~/renderer/components/PostOnboardingHub/logic/useCompleteAction";
import { AllModalNames } from "~/renderer/modals/types";
import type { PostOnboardingActionProps, PostOnboardingActionViewProps } from "./types";

const DEFAULT_TEST_ID = "post-onboarding-action";

export function usePostOnboardingActionViewModel(
  props: PostOnboardingActionProps,
): PostOnboardingActionViewProps {
  const {
    buttonLabelForAnalyticsEvent,
    completed,
    description,
    deviceModelId,
    lumenSymbol,
    postOnboardingActionId,
    shouldCompleteOnStart,
    startAction,
    testId = DEFAULT_TEST_ID,
    title,
  } = props;

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const recoverServices = useFeature("protectServicesDesktop");
  const protectId = recoverServices?.params?.protectId ?? "protect-prod";
  const { openDrawer: openActivationDrawer } = useLedgerSyncEntryPointViewModel({
    entryPoint: EntryPoint.postOnboarding,
    needEligibleDevice: true,
  });

  const isActionCompleted = completed;
  const completeAction = useCompleteActionCallback();

  const handleStartAction = useCallback(() => {
    const openModalCallback = (modalName: AllModalNames) => {
      dispatch(openModalWithReceiveFlow(modalName, { isFromPostOnboardingEntryPoint: true }));
    };
    const navigationCallback = (location: Record<string, unknown> | string) => {
      navigate(location);
    };
    if (deviceModelId !== null) {
      startAction({
        openModalCallback,
        navigationCallback,
        deviceModelId,
        openActivationDrawer,
        protectId,
        dispatch,
      });
      if (buttonLabelForAnalyticsEvent) {
        track("button_clicked", {
          button: buttonLabelForAnalyticsEvent,
          deviceModelId,
          flow: "post-onboarding",
          source: "Post onboarding widget",
        });
      }
    }
    if (shouldCompleteOnStart) {
      completeAction(postOnboardingActionId);
    }
  }, [
    buttonLabelForAnalyticsEvent,
    completeAction,
    deviceModelId,
    dispatch,
    navigate,
    openActivationDrawer,
    postOnboardingActionId,
    protectId,
    shouldCompleteOnStart,
    startAction,
  ]);

  const onRowActivate = useCallback(() => {
    if (isActionCompleted) return;
    handleStartAction();
    dispatch(closeFinishPostOnboarding());
  }, [dispatch, handleStartAction, isActionCompleted]);

  return useMemo(
    () => ({
      completed: isActionCompleted,
      description,
      lumenSymbol,
      onRowActivate,
      postOnboardingActionId,
      testId,
      title,
    }),
    [
      isActionCompleted,
      description,
      lumenSymbol,
      onRowActivate,
      postOnboardingActionId,
      testId,
      title,
    ],
  );
}
