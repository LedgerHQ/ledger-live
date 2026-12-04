import React from "react";
import SettingsRow from "~/components/SettingsRow";
import { useOnboardingStateActions } from "LLM/features/Settings/sections/debug/useOnboardingStateActions";

export default function ResetOnboardingStateRow() {
  const { resetOnboardingState } = useOnboardingStateActions();
  return (
    <SettingsRow
      hasBorderTop
      title="Reset onboarding state"
      desc="Sets the app as if the onboarding was never completed"
      onPress={resetOnboardingState}
    />
  );
}
