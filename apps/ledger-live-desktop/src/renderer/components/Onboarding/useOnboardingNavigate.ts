import { useMemo } from "react";
import {
  useLocation,
  useNavigate,
  type NavigateFunction,
  type NavigateOptions,
  type To,
} from "react-router";

const isOnboardingRoute = (to: To) =>
  (typeof to === "string" ? to : (to.pathname ?? "")).startsWith("/onboarding/");

/** In missing-device mode, onboarding steps replace each other and keep the mode in their route state. */
export function useOnboardingNavigate(): NavigateFunction {
  const navigate = useNavigate();
  const isMissingDevice = useLocation().state?.missingDevice === true;
  return useMemo(() => {
    if (!isMissingDevice) return navigate;
    const replaceNavigate = (to: To | number, options?: NavigateOptions) => {
      if (typeof to === "number") return navigate(to);
      return isOnboardingRoute(to)
        ? navigate(to, {
            ...options,
            replace: true,
            state: { ...options?.state, missingDevice: true },
          })
        : navigate(to, options);
    };
    return replaceNavigate as NavigateFunction;
  }, [isMissingDevice, navigate]);
}
