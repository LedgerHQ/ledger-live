import React from "react";
import { useNavigation, type NavigationProp, type ParamListBase } from "@react-navigation/native";
import { UnseededSuccessScreen } from "@features/flow-device-onboarding/native";
import { useCompleteSeededOnboarding } from "LLM/features/DeviceOnboarding/hooks/useCompleteSeededOnboarding";
import { resetToPortfolio } from "LLM/features/DeviceOnboarding/utils/exitActions";

export type UnseededSuccessKaraokeScreenProps = Readonly<{
  wasReadOnlyAtEntry: boolean;
  onDone?: () => void;
}>;

export function UnseededSuccessKaraokeScreen({
  wasReadOnlyAtEntry,
  onDone,
}: UnseededSuccessKaraokeScreenProps) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const completeOnboarding = useCompleteSeededOnboarding(wasReadOnlyAtEntry);

  return (
    <UnseededSuccessScreen
      onDone={() => {
        onDone?.();
        completeOnboarding();
        resetToPortfolio(navigation);
      }}
    />
  );
}
