import type { NavigateFunction } from "react-router";
import type { RecoverState } from "./Player";

export function returnToDeviceSetup(navigate: NavigateFunction, state: RecoverState | null) {
  const setup = state?.deviceOnboardingLocation;
  if (!setup) return false;

  navigate(setup, {
    replace: true,
    state: {
      ...setup.state,
      newSeedCompletion: state.newSeedCompletion,
      setupDevice: state.setupDevice,
    },
  });
  return true;
}
