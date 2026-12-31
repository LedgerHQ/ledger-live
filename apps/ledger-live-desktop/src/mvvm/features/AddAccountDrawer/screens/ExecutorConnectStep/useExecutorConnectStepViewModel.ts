import { useCallback, useState } from "react";
import type { Account } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { setDrawer } from "~/renderer/drawers/Provider";
import type { ExecutorConnectStepProps, ExecutorConnectStepViewModel } from "./types";

type Onboarding = { accounts: Account[]; device?: Device };

export function useExecutorConnectStepViewModel({
  introAccepted,
  onIntroAccepted,
  ...executorProps
}: ExecutorConnectStepProps): ExecutorConnectStepViewModel {
  const [onboarding, setOnboarding] = useState<Onboarding | null>(null);

  const handleOnboard = useCallback((accounts: Account[], device?: Device) => {
    setOnboarding({ accounts, device });
  }, []);
  const handleCancelIntro = useCallback(() => setDrawer(), []);

  const onboardingFlow = executorProps.addAccountFlow?.onboarding;
  const OnboardingStep = onboardingFlow && "Step" in onboardingFlow ? onboardingFlow.Step : null;
  const Intro = executorProps.addAccountFlow?.Intro;

  if (OnboardingStep && onboarding) {
    return {
      kind: "onboarding",
      Step: OnboardingStep,
      currency: executorProps.currency,
      accounts: onboarding.accounts,
      sessionDevice: onboarding.device,
      onComplete: executorProps.onComplete,
    };
  }
  if (Intro && !introAccepted) {
    return { kind: "intro", Intro, onAllow: onIntroAccepted, onCancel: handleCancelIntro };
  }
  return { kind: "executor", executorProps: { ...executorProps, onOnboard: handleOnboard } };
}
