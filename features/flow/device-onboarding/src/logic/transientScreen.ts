import type { FlowModel } from "../screens/Flow/types";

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

function holdScreenWithLiveOverlays(previous: FlowModel, current: FlowModel): FlowModel {
  const live = liveOverlaysOf(current);
  const suspendSheets =
    current.status === "checks"
      ? current.checks.suspendSheets
      : (live.suspendSheets ??
        Boolean(
          live.unlockSheet ||
          live.powerOnSheet ||
          live.reconnectSheet ||
          live.quitConfirmation?.isOpen,
        ));

  if (previous.status === "checks") {
    const overlaysUnchanged =
      Boolean(previous.checks.suspendSheets) === Boolean(suspendSheets) &&
      previous.unlockSheet === live.unlockSheet &&
      previous.powerOnSheet === live.powerOnSheet &&
      previous.reconnectSheet === live.reconnectSheet &&
      previous.quitConfirmation === live.quitConfirmation;
    if (overlaysUnchanged) return previous;
    return {
      ...previous,
      checks: { ...previous.checks, suspendSheets },
      unlockSheet: live.unlockSheet,
      powerOnSheet: live.powerOnSheet,
      reconnectSheet: live.reconnectSheet,
      quitConfirmation: live.quitConfirmation,
    };
  }

  if (previous.status === "unseededIntroKaraoke") {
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

  if (previous.status === "recoverRestore") {
    if (
      previous.unlockSheet === live.unlockSheet &&
      previous.quitConfirmation === live.quitConfirmation
    ) {
      return previous;
    }
    return { ...previous, unlockSheet: live.unlockSheet, quitConfirmation: live.quitConfirmation };
  }

  if (previous.status === "setup") {
    if (
      Boolean(previous.setup.suspendSheets) === Boolean(suspendSheets) &&
      previous.unlockSheet === live.unlockSheet &&
      previous.powerOnSheet === live.powerOnSheet &&
      previous.reconnectSheet === live.reconnectSheet &&
      previous.quitConfirmation === live.quitConfirmation
    ) {
      return previous;
    }
    return {
      ...previous,
      setup: { ...previous.setup, suspendSheets },
      unlockSheet: live.unlockSheet,
      powerOnSheet: live.powerOnSheet,
      reconnectSheet: live.reconnectSheet,
      quitConfirmation: live.quitConfirmation,
    };
  }

  return previous.quitConfirmation === current.quitConfirmation
    ? previous
    : { ...previous, quitConfirmation: current.quitConfirmation };
}

/** The sheets and quit confirmation that the device is showing right now, whatever the screen. */
function liveOverlaysOf(model: FlowModel) {
  return {
    unlockSheet: "unlockSheet" in model ? (model.unlockSheet ?? null) : null,
    powerOnSheet: "powerOnSheet" in model ? (model.powerOnSheet ?? null) : null,
    reconnectSheet: "reconnectSheet" in model ? (model.reconnectSheet ?? null) : null,
    suspendSheets:
      model.status === "checks"
        ? model.checks.suspendSheets
        : "suspendSheets" in model
          ? model.suspendSheets
          : undefined,
    quitConfirmation: model.quitConfirmation,
  };
}

export function flowTransitionKey(model: FlowModel): string {
  return model.status;
}
