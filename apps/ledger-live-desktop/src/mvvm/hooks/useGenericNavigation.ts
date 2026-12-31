import { useCallback, useState } from "react";

interface UseGenericNavigationProps<TStep, TDirection> {
  stepOrder: TStep[];
  initialStep: TStep;
  forwardDirection: TDirection;
  backwardDirection: TDirection;
}

export function useGenericNavigation<TStep, TDirection>({
  stepOrder,
  initialStep,
  forwardDirection,
  backwardDirection,
}: UseGenericNavigationProps<TStep, TDirection>) {
  const [currentStep, setCurrentStep] = useState<TStep>(initialStep);
  const [navigationDirection, setNavigationDirection] = useState<TDirection>(forwardDirection);

  const goToStep = useCallback(
    (nextStep: TStep) => {
      const prevIdx = stepOrder.indexOf(currentStep);
      const nextIdx = stepOrder.indexOf(nextStep);
      if (nextIdx > prevIdx) {
        setNavigationDirection(forwardDirection);
      } else if (nextIdx < prevIdx) {
        setNavigationDirection(backwardDirection);
      }
      setCurrentStep(nextStep);
    },
    [currentStep, stepOrder, forwardDirection, backwardDirection],
  );

  return {
    currentStep,
    navigationDirection,
    goToStep,
    setCurrentStep,
  };
}
