import {
  finishesSetupOnQuit,
  isFirmwareUpdateDelegated,
  isHeldBackUpdatePending,
  SeedPath,
} from "@features/platform-device-onboarding";
import type { OnboardingRun } from "@features/platform-device-onboarding";
import type { QuitConfirmationModel } from "../types";
import { awaitingSessionAfterFirmwareUpdateState } from "./sessionStates";

export type BackEvent = {
  preventDefault: () => void;
  data: { action: { type: string } };
};

export type LeaveActions = {
  allowLeave: boolean;
  state: string | null;
  unseeded: boolean;
  seedPath: SeedPath | null;
  confirmsQuit: boolean;
  resumingSetupChecks?: boolean;
  quitConfirmationOpen: boolean;
  leaveFirmwareReconnect: () => void;
  closeFirmwareHandover: () => void;
  requestQuit: () => void;
  continueSetup: () => void;
  quitMachine: () => void;
  leave: () => void;
  leaveFinishedSetup: () => void;
  dismissRestore: () => boolean;
};

export function showsUnseededSuccess({
  unseeded,
  state,
  seedPath,
}: Pick<LeaveActions, "unseeded" | "state" | "seedPath">) {
  return unseeded && state === "done" && seedPath !== SeedPath.NewSeed;
}

function exitsReconnectDirectly(
  state: string | null,
  { confirmsQuit, resumingSetupChecks }: Pick<LeaveActions, "confirmsQuit" | "resumingSetupChecks">,
): boolean {
  return (
    state === awaitingSessionAfterFirmwareUpdateState && !(resumingSetupChecks && confirmsQuit)
  );
}

export function blockBack(event: BackEvent, actions: LeaveActions) {
  if (actions.allowLeave) return;
  const action = event.data.action.type;
  if (action !== "GO_BACK" && action !== "POP") return;
  event.preventDefault();
  if (actions.dismissRestore()) return;
  if (showsUnseededSuccess(actions)) {
    actions.leaveFinishedSetup();
    return;
  }
  if (exitsReconnectDirectly(actions.state, actions)) {
    actions.leaveFirmwareReconnect();
    return;
  }
  if (actions.state) {
    if (actions.confirmsQuit && actions.quitConfirmationOpen) actions.continueSetup();
    else if (isFirmwareUpdateDelegated(actions.state)) actions.closeFirmwareHandover();
    else if (actions.confirmsQuit) actions.requestQuit();
    else actions.quitMachine();
    return;
  }
  actions.leave();
}

export function quitOrLeaveSession(actions: LeaveActions) {
  if (actions.state) {
    if (actions.confirmsQuit) {
      actions.requestQuit();
      return;
    }
    actions.quitMachine();
    return;
  }
  actions.leave();
}

export function setupQuit(
  actions: Readonly<{
    confirmsQuit: boolean;
    resumingSetupChecks?: boolean;
    liveState: string | null;
    state: string | null;
    requestQuit: () => void;
    leaveFirmwareReconnect: () => void;
    closeFirmwareHandover: () => void;
    quitMachine: () => void;
  }>,
): () => void {
  if (exitsReconnectDirectly(actions.liveState, actions)) {
    return actions.leaveFirmwareReconnect;
  }
  if (actions.confirmsQuit) return actions.requestQuit;
  if (isFirmwareUpdateDelegated(actions.state)) return actions.closeFirmwareHandover;
  return actions.quitMachine;
}

export function genuineCheckCompleted(context: OnboardingRun["context"]): boolean {
  return context?.verdictMatchesSession === true;
}

/** When leaving asks first, and whether the held-back update still waits for an answer. */
export function leaveRules(
  flat: OnboardingRun["context"],
  machine: NonNullable<OnboardingRun["snapshot"]>["context"] | undefined,
) {
  const onboardedOnEntry = flat?.onboardedOnEntry ?? null;
  // Leaving after setup ends it instead of losing it, as the machine does on QUIT.
  const setupDone = machine !== undefined && finishesSetupOnQuit(machine);
  const unseededMidSetup = onboardedOnEntry === false && !setupDone;
  const seededBeforeGenuineCheck = onboardedOnEntry === true && !genuineCheckCompleted(flat);
  return {
    confirmsQuit: unseededMidSetup || seededBeforeGenuineCheck,
    heldBackUpdatePending: machine !== undefined && isHeldBackUpdatePending(machine),
  };
}

export function quitConfirmationWhileUnlocked(
  confirmsQuit: boolean,
  open: boolean,
  holdingLockedScreen: boolean,
  stepName: string,
  onContinue: () => void,
  onLeave: () => void,
): QuitConfirmationModel | null {
  if (!confirmsQuit) return null;
  return {
    isOpen: open && !holdingLockedScreen,
    stepName,
    onContinue: holdingLockedScreen ? () => undefined : onContinue,
    onLeave,
  };
}
