import { useState } from "react";
import type { DeviceActionModelId } from "@features/platform-device-action-content";
import type { RebootStep } from "./illustrations/rebootStep";
import { getRebootRestartButton, getRebootTurnOff } from "./rebootIllustrations";

/** The pages after the reconnection step are notes on it, so they keep the second step lit. */
const toRebootStep = (page: number): RebootStep => (page === 1 ? 1 : 2);

export function useRebootTimedOutContentViewModel(actionModelId: DeviceActionModelId | null) {
  const [currentPage, setCurrentPage] = useState(1);

  return {
    currentPage,
    onPageChange: setCurrentPage,
    activeStep: toRebootStep(currentPage),
    turnOff: getRebootTurnOff(actionModelId),
    restartButton: getRebootRestartButton(actionModelId),
  };
}
