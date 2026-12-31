import { isFirmwareCheckFailed } from "@features/platform-device-onboarding";
import { onboardingButtons } from "@features/platform-device-onboarding-analytics";
import type { ChecksScreenProps } from "../screens/Checks/types";
import type { ChecksScreenState } from "../types";
import { toChecksHandlers, type ChecksEvent } from "./checksHandlers";
import { toChecksError, toFirmwareUpdate } from "./checksPhase";
import type { ChecksTracking } from "./checksTracking";

type ChecksScreenFromHost = "device" | "hasExperimentalHeader" | "onOpenExperimentalSettings";

export type ChecksScreenFields = Omit<ChecksScreenProps, ChecksScreenFromHost>;

export type ChecksScreenPropsInput = Readonly<{
  machineState: string | null;
  screenState: ChecksScreenState;
  genuineFailureKind: string | null;
  inChecksPhase: boolean;
  firmwareVersion: string | null;
  availableFirmwareVersion: string | null;
  firmwareUpToDate: boolean;
  suspendSheets: boolean;
  updateAfterSetup: boolean;
  tracking: ChecksTracking;
  send: (event: ChecksEvent) => unknown;
  onUpdateAccepted: () => void;
  onQuit?: () => void;
}>;

export function toChecksScreenProps({
  machineState,
  screenState,
  genuineFailureKind,
  inChecksPhase,
  firmwareVersion,
  availableFirmwareVersion,
  firmwareUpToDate,
  suspendSheets,
  updateAfterSetup,
  tracking,
  send,
  onUpdateAccepted,
  onQuit,
}: ChecksScreenPropsInput): ChecksScreenFields {
  return {
    suspendSheets,
    updateAfterSetup,
    state: screenState,
    error: toChecksError(machineState, genuineFailureKind),
    update: inChecksPhase ? toFirmwareUpdate(firmwareVersion, availableFirmwareVersion) : null,
    firmwareUpToDate,
    ...toChecksHandlers({
      machineState,
      send,
      beforeStart: () => tracking.trackClick(onboardingButtons.initiateGenuineCheck),
      beforeDeclineUpdate: () => tracking.trackClick(onboardingButtons.skipUpdate),
    }),
    onContinueWithoutUpdate: () => send({ type: "USER_DECLINE" }),
    onSkipFirmwareCheck:
      updateAfterSetup && isFirmwareCheckFailed(machineState)
        ? () => send({ type: "SKIP" })
        : undefined,
    onRequestUpdate: () => {
      tracking.trackClick(onboardingButtons.continue);
      onUpdateAccepted();
    },
    onInstallUpdate: () => tracking.trackClick(onboardingButtons.installUpdate),
    onUpdateSheetClosed: () => tracking.trackClick(onboardingButtons.close),
    screensFor: tracking.screensFor,
    funnelProps: tracking.funnelProps,
    onContinue:
      machineState === "checks.checksSucceeded"
        ? () => {
            tracking.trackClick(onboardingButtons.continue);
            send({ type: "CONTINUE" });
          }
        : undefined,
    onQuit,
    onCloseScreen: () => tracking.trackClick(onboardingButtons.close),
  };
}
