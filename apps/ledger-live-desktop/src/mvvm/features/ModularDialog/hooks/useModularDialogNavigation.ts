import { useGenericNavigation } from "LLD/hooks/useGenericNavigation";
import { MODULAR_DIALOG_STEP, ModularDialogStep, NAVIGATION_DIRECTION } from "../types";

const ACCOUNT_SELECTION_STEP_ORDER: ModularDialogStep[] = [
  "ASSET_SELECTION",
  "NETWORK_SELECTION",
  "ACCOUNT_SELECTION",
];

export function useModularDialogNavigation(
  initialStep: ModularDialogStep = MODULAR_DIALOG_STEP.ASSET_SELECTION,
) {
  return useGenericNavigation({
    stepOrder: ACCOUNT_SELECTION_STEP_ORDER,
    initialStep,
    forwardDirection: NAVIGATION_DIRECTION.FORWARD,
    backwardDirection: NAVIGATION_DIRECTION.BACKWARD,
  });
}
