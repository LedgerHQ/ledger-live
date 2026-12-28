import type { FlowModel } from "../screens/Flow/types";

type CheckedModel = Extract<FlowModel, { status: "checks" }>;
type IntroModel = Extract<FlowModel, { status: "unseededIntroKaraoke" }>;
type RecoverRestoreModel = Extract<FlowModel, { status: "recoverRestore" }>;
type SetupModel = Extract<FlowModel, { status: "setup" }>;
type LiveOverlays = ReturnType<typeof liveOverlaysOf>;

export function isTransientFlowModel(model: FlowModel): boolean {
  if (model.status === "connecting") return true;
  if (model.status === "checks" && model.checks.state === "synchronizing") return true;
  return false;
}

/**
 * Keeps the last committed non-transient screen on display while the machine is deciding or
 * exiting (US-04), while always letting connection failures surface. A failure is never held:
 * once it is on screen, a retry shows its own progress instead of the failure.
 */
export function resolveCommittedFlowModel(
  current: FlowModel,
  previous: FlowModel | null,
): FlowModel {
  if (current.status === "failed") return current;
  if (
    previous !== null &&
    previous.status !== "failed" &&
    !isTransientFlowModel(previous) &&
    isTransientFlowModel(current)
  ) {
    return holdScreenWithLiveOverlays(previous, current);
  }
  return current;
}

/**
 * The close action the device is waiting on right now. A held screen would otherwise keep the
 * close action it was rendered with, which can predate a firmware reboot's reconnect-abort.
 */
function liveQuitOf(current: FlowModel): (() => void) | undefined {
  if (current.status === "connecting") return current.onQuit;
  if (current.status === "checks") return current.checks.onQuit;
  return undefined;
}

function holdScreenWithLiveOverlays(previous: FlowModel, current: FlowModel): FlowModel {
  const live = liveOverlaysOf(current);
  const liveQuit = liveQuitOf(current);
  switch (previous.status) {
    case "checks":
      return holdChecks(previous, live, resolveSuspendSheets(current, live), liveQuit);
    case "setup":
      return holdSetup(previous, live, resolveSuspendSheets(current, live), liveQuit);
    case "unseededIntroKaraoke":
      return holdIntro(previous, live);
    case "recoverRestore":
      return holdRecoverRestore(previous, live);
    default:
      return previous.quitConfirmation === current.quitConfirmation
        ? previous
        : { ...previous, quitConfirmation: current.quitConfirmation };
  }
}

function resolveSuspendSheets(current: FlowModel, live: LiveOverlays): boolean | undefined {
  if (current.status === "checks") return current.checks.suspendSheets;
  return (
    live.suspendSheets ??
    Boolean(
      live.unlockSheet || live.powerOnSheet || live.reconnectSheet || live.quitConfirmation?.isOpen,
    )
  );
}

function sameSheetOverlays(
  held: Pick<LiveOverlays, "unlockSheet" | "powerOnSheet" | "reconnectSheet" | "quitConfirmation">,
  live: LiveOverlays,
): boolean {
  return (
    held.unlockSheet === live.unlockSheet &&
    held.powerOnSheet === live.powerOnSheet &&
    held.reconnectSheet === live.reconnectSheet &&
    held.quitConfirmation === live.quitConfirmation
  );
}

function holdChecks(
  previous: CheckedModel,
  live: LiveOverlays,
  suspendSheets: boolean | undefined,
  liveQuit: (() => void) | undefined,
): FlowModel {
  if (
    Boolean(previous.checks.suspendSheets) === Boolean(suspendSheets) &&
    sameSheetOverlays(previous, live) &&
    previous.checks.onQuit === liveQuit
  ) {
    return previous;
  }
  return {
    ...previous,
    checks: { ...previous.checks, suspendSheets, onQuit: liveQuit },
    unlockSheet: live.unlockSheet,
    powerOnSheet: live.powerOnSheet,
    reconnectSheet: live.reconnectSheet,
    quitConfirmation: live.quitConfirmation,
  };
}

function holdSetup(
  previous: SetupModel,
  live: LiveOverlays,
  suspendSheets: boolean | undefined,
  liveQuit: (() => void) | undefined,
): FlowModel {
  // Setup needs a close action, so a transient screen without one keeps the held one.
  const onQuit = liveQuit ?? previous.setup.onQuit;
  if (
    Boolean(previous.setup.suspendSheets) === Boolean(suspendSheets) &&
    sameSheetOverlays(previous, live) &&
    previous.setup.onQuit === onQuit
  ) {
    return previous;
  }
  return {
    ...previous,
    setup: { ...previous.setup, suspendSheets, onQuit },
    unlockSheet: live.unlockSheet,
    powerOnSheet: live.powerOnSheet,
    reconnectSheet: live.reconnectSheet,
    quitConfirmation: live.quitConfirmation,
  };
}

function holdIntro(previous: IntroModel, live: LiveOverlays): FlowModel {
  const introSuspendSheets =
    live.suspendSheets ?? Boolean(live.unlockSheet || live.quitConfirmation?.isOpen);
  if (
    Boolean(previous.unseededIntroKaraoke.suspendSheets) === Boolean(introSuspendSheets) &&
    previous.unlockSheet === live.unlockSheet &&
    previous.quitConfirmation === live.quitConfirmation
  ) {
    return previous;
  }
  return {
    ...previous,
    unseededIntroKaraoke: {
      ...previous.unseededIntroKaraoke,
      suspendSheets: introSuspendSheets,
    },
    unlockSheet: live.unlockSheet,
    quitConfirmation: live.quitConfirmation,
  };
}

function holdRecoverRestore(previous: RecoverRestoreModel, live: LiveOverlays): FlowModel {
  if (
    previous.unlockSheet === live.unlockSheet &&
    previous.quitConfirmation === live.quitConfirmation
  ) {
    return previous;
  }
  return { ...previous, unlockSheet: live.unlockSheet, quitConfirmation: live.quitConfirmation };
}

/** The sheets and quit confirmation that the device is showing right now, whatever the screen. */
function liveOverlaysOf(model: FlowModel) {
  return {
    unlockSheet: "unlockSheet" in model ? (model.unlockSheet ?? null) : null,
    powerOnSheet: "powerOnSheet" in model ? (model.powerOnSheet ?? null) : null,
    reconnectSheet: "reconnectSheet" in model ? (model.reconnectSheet ?? null) : null,
    suspendSheets: liveSuspendSheetsOf(model),
    quitConfirmation: model.quitConfirmation,
  };
}

function liveSuspendSheetsOf(model: FlowModel): boolean | undefined {
  if (model.status === "checks") return model.checks.suspendSheets;
  if ("suspendSheets" in model) return model.suspendSheets;
  return undefined;
}

export function flowTransitionKey(model: FlowModel): string {
  return model.status;
}
