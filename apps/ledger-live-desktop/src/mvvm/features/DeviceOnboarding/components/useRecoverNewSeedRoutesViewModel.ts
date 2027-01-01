import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useMatch, type Location } from "react-router";
import type { RecoverState } from "~/renderer/screens/recover/Player";
import { DEVICE_ONBOARDING_CONNECT_ROUTE } from "../utils/routes";

export const NewSeedOpen = createContext(false);
export const useRecoverNewSeedOpen = () => useContext(NewSeedOpen);

const setupRoutes = new Set([
  DEVICE_ONBOARDING_CONNECT_ROUTE,
  "/settings/debug/deviceOnboarding",
  "/settings/developer/device-onboarding-qa",
  "/devtools",
]);

export function useRecoverNewSeedRoutesViewModel() {
  const location: Location<RecoverState | null> = useLocation();
  const recover = useMatch("/recover/:appId");
  const setup = location.state?.deviceOnboardingLocation;
  const background = recover && setup && setupRoutes.has(setup.pathname) ? setup : undefined;
  const setupLocation = background ?? (setupRoutes.has(location.pathname) ? location : undefined);
  const isOpen = !!background;
  const completion = setupLocation && location.state?.newSeedCompletion;

  // After unlock there is no live setup screen to return to.
  const [restore, setRestore] = useState(() => !!completion);
  if (restore && !completion) setRestore(false);

  const recoverRef = useRef<HTMLElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (isOpen) {
      const active = document.activeElement;
      returnFocus.current = active instanceof HTMLElement ? active : null;
      recoverRef.current?.focus();
    } else {
      returnFocus.current?.focus();
      returnFocus.current = null;
    }
  }, [isOpen]);

  return {
    setupLocation,
    isOpen,
    recoverRef,
    resume:
      restore && completion ? { ...completion, setupDevice: location.state?.setupDevice } : null,
  };
}
