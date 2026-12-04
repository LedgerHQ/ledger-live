import React from "react";
import SettingsRow from "~/components/SettingsRow";
import { useOnboardingStateActions } from "LLM/features/Settings/sections/debug/useOnboardingStateActions";

export default function SkipOnboardingRow() {
  const { skipOnboarding } = useOnboardingStateActions();
  return (
    <SettingsRow
      title="Skip onboarding"
      desc="Sets the app as if the onboarding has been completed"
      onPress={skipOnboarding}
    />
  );
}
