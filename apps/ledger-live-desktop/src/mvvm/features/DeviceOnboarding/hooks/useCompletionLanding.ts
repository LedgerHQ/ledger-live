import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { useRedirectToPostOnboardingCallback } from "~/renderer/hooks/useAutoRedirectToPostOnboarding";

type Input = Readonly<{
  hasCompleted: boolean;
  wasReadOnlyAtEntry: boolean;
}>;

/** The landing waits for a render: the redirect reads the settings the completion just saved. */
export function useCompletionLanding({ hasCompleted, wasReadOnlyAtEntry }: Input) {
  const navigate = useNavigate();
  const redirectToPostOnboarding = useRedirectToPostOnboardingCallback();
  const hasLandedRef = useRef(false);

  useEffect(() => {
    if (!hasCompleted || hasLandedRef.current) return;
    hasLandedRef.current = true;
    if (wasReadOnlyAtEntry && redirectToPostOnboarding()) return;
    navigate("/");
  }, [hasCompleted, navigate, redirectToPostOnboarding, wasReadOnlyAtEntry]);
}
