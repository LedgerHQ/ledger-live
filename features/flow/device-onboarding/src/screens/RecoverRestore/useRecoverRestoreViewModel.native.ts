import { track } from "@shared/analytics";
import { useRecoverRestoreCopy } from "../../copy/useRecoverCopy";
import type { RecoverRestoreScreenProps, RecoverRestoreViewProps } from "./types";

export const restoreWithRecoverPage = "Onboarding - Restore with Recover";
const continueToRecoverButton = "Continue to Ledger Recover";
const closeButton = "close";

const restoreEventProps = {
  sourceFlow: "onboarding",
  source: "Onboarding - Restore",
  seedConfiguration: "recover_seed",
} as const;

function trackRestoreButton(
  button: string,
  deviceType: string | null,
  deviceVersion: string | null,
) {
  track("button_clicked", {
    button,
    page: restoreWithRecoverPage,
    ...restoreEventProps,
    ...(deviceType === null ? {} : { deviceType }),
    ...(deviceVersion === null ? {} : { onboardingDeviceVersion: deviceVersion }),
  });
}

export function useRecoverRestoreViewModel({
  deviceType,
  deviceVersion,
  hasExperimentalHeader = false,
  onClose,
  onContinue,
}: RecoverRestoreScreenProps): RecoverRestoreViewProps {
  const copy = useRecoverRestoreCopy();

  return {
    title: copy.title,
    description: copy.description,
    rows: [
      { id: "identity", number: 1, description: copy.identity },
      { id: "phrase", number: 2, description: copy.phrase },
    ],
    continueLabel: copy.continueLabel,
    closeLabel: copy.closeLabel,
    hasExperimentalHeader,
    deviceType,
    deviceVersion,
    onClose: () => {
      trackRestoreButton(closeButton, deviceType, deviceVersion);
      onClose();
    },
    onContinue: () => {
      trackRestoreButton(continueToRecoverButton, deviceType, deviceVersion);
      onContinue();
    },
  };
}

export { restoreEventProps };
