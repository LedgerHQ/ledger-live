import { useCallback } from "react";
import { useNavigate } from "react-router";
import { useSelector } from "LLD/hooks/redux";
import { hasCompletedOnboardingSelector } from "~/renderer/reducers/settings";

export function useCloseDeviceOnboarding(): () => void {
  const navigate = useNavigate();
  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);
  return useCallback(() => {
    navigate(hasCompletedOnboarding ? "/" : "/onboarding/welcome");
  }, [hasCompletedOnboarding, navigate]);
}
