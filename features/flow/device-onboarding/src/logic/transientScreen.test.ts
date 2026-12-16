import { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { FlowModel } from "../screens/Flow/types";
import {
  flowTransitionKey,
  isTransientFlowModel,
  resolveCommittedFlowModel,
} from "./transientScreen";

const baseChecks: Extract<FlowModel, { status: "checks" }> = {
  status: "checks",
  checks: {
    device: { id: "d1", name: "Nano X", modelId: DeviceModelId.NANO_X, wired: true },
    state: "checking",
    error: null,
    update: null,
    firmwareUpToDate: true,
    onStart: jest.fn(),
    onRetry: jest.fn(),
    onAcceptUpdate: jest.fn(),
    onDeclineUpdate: jest.fn(),
    onQuit: jest.fn(),
    onContinue: jest.fn(),
    onCloseSheet: jest.fn(),
  },
  unlockSheet: null,
  powerOnSheet: null,
  reconnectSheet: null,
  quitConfirmation: null,
};

const connecting: FlowModel = {
  status: "connecting",
  title: "Connecting",
  closeLabel: "Close",
  onQuit: jest.fn(),
  quitConfirmation: null,
};

const synchronizing: FlowModel = {
  ...baseChecks,
  checks: { ...baseChecks.checks, state: "synchronizing" },
};

const failed: FlowModel = {
  status: "failed",
  title: "Failed",
  retryLabel: "Retry",
  closeLabel: "Close",
  onRetry: jest.fn(),
  onQuit: jest.fn(),
  quitConfirmation: null,
};

describe("transientScreen", () => {
  it("marks connecting and synchronizing checks as transient", () => {
    expect(isTransientFlowModel(connecting)).toBe(true);
    expect(isTransientFlowModel(synchronizing)).toBe(true);
    expect(isTransientFlowModel(baseChecks)).toBe(false);
    expect(isTransientFlowModel(failed)).toBe(false);
  });

  it("holds the previous committed screen instead of flashing connecting or synchronizing", () => {
    expect(resolveCommittedFlowModel(connecting, baseChecks).status).toBe("checks");
    expect(resolveCommittedFlowModel(synchronizing, baseChecks)).toEqual(baseChecks);
  });

  it("always lets failed surface even when a previous committed screen exists", () => {
    expect(resolveCommittedFlowModel(failed, baseChecks)).toBe(failed);
  });

  it("shows the retry progress after a failed connection instead of keeping the failure", () => {
    expect(resolveCommittedFlowModel(connecting, failed)).toBe(connecting);
  });

  it("shows the unlock checks after a retry instead of keeping the failure", () => {
    expect(resolveCommittedFlowModel(synchronizing, failed)).toBe(synchronizing);
  });

  it("keeps the committed checks body while applying the live unlock sheet and suspension", () => {
    const unlockSheet = { deviceModelId: DeviceModelId.NANO_X, deviceName: "Nano X" };
    const locked: FlowModel = {
      ...synchronizing,
      checks: { ...synchronizing.checks, suspendSheets: true },
      unlockSheet,
    };

    const resolved = resolveCommittedFlowModel(locked, baseChecks);

    expect(resolved.status).toBe("checks");
    if (resolved.status !== "checks") return;
    expect(resolved.checks.state).toBe("checking");
    expect(resolved.checks.suspendSheets).toBe(true);
    expect(resolved.unlockSheet).toBe(unlockSheet);
    expect(resolved.powerOnSheet).toBeNull();
  });

  it("shows the transient screen itself when nothing was committed yet", () => {
    expect(resolveCommittedFlowModel(connecting, null)).toBe(connecting);
    expect(resolveCommittedFlowModel(synchronizing, null)).toBe(synchronizing);
  });

  describe("live overlays over a held screen that is not checks", () => {
    type IntroModel = Extract<FlowModel, { status: "unseededIntroKaraoke" }>;
    type SetupModel = Extract<FlowModel, { status: "setup" }>;
    const intro: IntroModel = {
      status: "unseededIntroKaraoke",
      unseededIntroKaraoke: {} as IntroModel["unseededIntroKaraoke"],
      unlockSheet: null,
      quitConfirmation: null,
    };
    const setup: SetupModel = {
      status: "setup",
      setup: { onQuit: baseChecks.checks.onQuit } as SetupModel["setup"],
      unlockSheet: null,
      powerOnSheet: null,
      reconnectSheet: null,
      quitConfirmation: null,
    };

    it("shows the unlock sheet over the held intro and suspends its sheets", () => {
      const unlockSheet = { deviceModelId: DeviceModelId.NANO_X, deviceName: "Nano X" };
      const locked: FlowModel = { ...synchronizing, unlockSheet };

      const resolved = resolveCommittedFlowModel(locked, intro);

      expect(resolved.status).toBe("unseededIntroKaraoke");
      if (resolved.status !== "unseededIntroKaraoke") return;
      expect(resolved.unlockSheet).toBe(unlockSheet);
      expect(resolved.unseededIntroKaraoke.suspendSheets).toBe(true);
    });

    it("keeps the held intro as the same object when no overlay changed", () => {
      expect(resolveCommittedFlowModel(synchronizing, intro)).toBe(intro);
    });

    it("shows the power-on and reconnect sheets over the held setup and suspends its sheets", () => {
      const powerOnSheet = {} as NonNullable<SetupModel["powerOnSheet"]>;
      const reconnectSheet = {} as NonNullable<SetupModel["reconnectSheet"]>;
      const live: FlowModel = {
        ...synchronizing,
        checks: { ...synchronizing.checks, suspendSheets: true },
        powerOnSheet,
        reconnectSheet,
      };

      const resolved = resolveCommittedFlowModel(live, setup);

      expect(resolved.status).toBe("setup");
      if (resolved.status !== "setup") return;
      expect(resolved.powerOnSheet).toBe(powerOnSheet);
      expect(resolved.reconnectSheet).toBe(reconnectSheet);
      expect(resolved.setup.suspendSheets).toBe(true);
    });

    it("keeps the held setup as the same object when no overlay changed", () => {
      expect(resolveCommittedFlowModel(synchronizing, setup)).toBe(setup);
    });
  });

  it("clears stale sheets on a held checks screen when transitioning to connecting", () => {
    const unlockSheet = { deviceModelId: DeviceModelId.NANO_X, deviceName: "Nano X" };
    const heldWithUnlock: FlowModel = {
      ...baseChecks,
      checks: { ...baseChecks.checks, suspendSheets: true },
      unlockSheet,
    };

    const resolved = resolveCommittedFlowModel(connecting, heldWithUnlock);

    expect(resolved.status).toBe("checks");
    if (resolved.status !== "checks") return;
    expect(resolved.unlockSheet).toBeNull();
    expect(resolved.powerOnSheet).toBeNull();
    expect(resolved.reconnectSheet).toBeNull();
    expect(resolved.checks.suspendSheets).toBe(false);
  });

  it("propagates live overlays from connecting onto a held checks screen", () => {
    const unlockSheet = { deviceModelId: DeviceModelId.NANO_X, deviceName: "Nano X" };
    const connectingWithUnlock: FlowModel = {
      ...connecting,
      unlockSheet,
      suspendSheets: true,
    };

    const resolved = resolveCommittedFlowModel(connectingWithUnlock, baseChecks);

    expect(resolved.status).toBe("checks");
    if (resolved.status !== "checks") return;
    expect(resolved.unlockSheet).toBe(unlockSheet);
    expect(resolved.checks.suspendSheets).toBe(true);
  });

  it("updates quitConfirmation on the held screen", () => {
    const quitConfirmation = {
      isOpen: true,
      stepName: "Checks",
      onContinue: jest.fn(),
      onLeave: jest.fn(),
    };
    const resolved = resolveCommittedFlowModel({ ...connecting, quitConfirmation }, baseChecks);
    expect(resolved.status).toBe("checks");
    expect(resolved.quitConfirmation).toBe(quitConfirmation);
  });

  it("returns the status as the transition key", () => {
    expect(flowTransitionKey(baseChecks)).toBe("checks");
    expect(flowTransitionKey(failed)).toBe("failed");
  });

  describe("close action over a held screen", () => {
    type SetupModel = Extract<FlowModel, { status: "setup" }>;

    function heldSetup(onQuit: () => void): SetupModel {
      return {
        status: "setup",
        setup: { onQuit } as SetupModel["setup"],
        unlockSheet: null,
        powerOnSheet: null,
        reconnectSheet: null,
        quitConfirmation: null,
      };
    }

    it("hands a held setup the close action of the connecting screen that replaces it", () => {
      const preUpdateQuit = jest.fn();
      const reconnectAbort = jest.fn();
      const reconnecting: FlowModel = { ...connecting, onQuit: reconnectAbort };

      const resolved = resolveCommittedFlowModel(reconnecting, heldSetup(preUpdateQuit));

      expect(resolved.status).toBe("setup");
      if (resolved.status !== "setup") return;
      resolved.setup.onQuit?.();
      expect(reconnectAbort).toHaveBeenCalledTimes(1);
      expect(preUpdateQuit).not.toHaveBeenCalled();
    });

    it("keeps the held setup as the same object when its close action did not change", () => {
      const quit = jest.fn();
      const held = heldSetup(quit);
      const sameQuit: FlowModel = { ...connecting, onQuit: quit };

      expect(resolveCommittedFlowModel(sameQuit, held)).toBe(held);
    });

    it("hands a held checks screen the close action of the transient screen that replaces it", () => {
      const reconnectAbort = jest.fn();
      const reconnecting: FlowModel = { ...connecting, onQuit: reconnectAbort };

      const resolved = resolveCommittedFlowModel(reconnecting, baseChecks);

      expect(resolved.status).toBe("checks");
      if (resolved.status !== "checks") return;
      resolved.checks.onQuit?.();
      expect(reconnectAbort).toHaveBeenCalledTimes(1);
    });

    it("hands a held checks screen the close action of a synchronizing checks replacing it", () => {
      const syncQuit = jest.fn();
      const syncing: FlowModel = {
        ...synchronizing,
        checks: { ...synchronizing.checks, onQuit: syncQuit },
      };

      const resolved = resolveCommittedFlowModel(syncing, baseChecks);

      expect(resolved.status).toBe("checks");
      if (resolved.status !== "checks") return;
      expect(resolved.checks.onQuit).toBe(syncQuit);
    });

    it("leaves the held recover restore screen's own close action alone", () => {
      const onClose = jest.fn();
      const held: FlowModel = {
        status: "recoverRestore",
        recoverRestore: { onClose, onContinue: jest.fn() } as unknown as Extract<
          FlowModel,
          { status: "recoverRestore" }
        >["recoverRestore"],
        unlockSheet: null,
        quitConfirmation: null,
      };

      const resolved = resolveCommittedFlowModel(synchronizing, held);

      expect(resolved).toBe(held);
      if (resolved.status !== "recoverRestore") return;
      resolved.recoverRestore.onClose();
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
