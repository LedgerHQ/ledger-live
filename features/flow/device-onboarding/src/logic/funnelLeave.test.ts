import { SeedPath } from "@features/platform-device-onboarding";
import {
  blockBack,
  leaveRules,
  quitConfirmationWhileUnlocked,
  quitOrLeaveSession,
  setupQuit,
  showsUnseededSuccess,
  type BackEvent,
  type LeaveActions,
} from "./funnelLeave";
import { awaitingSessionAfterFirmwareUpdateState } from "./sessionStates";

const delegatedState = "checks.firmwareUpdateDelegated";

function makeActions(overrides: Partial<LeaveActions> = {}): LeaveActions {
  return {
    allowLeave: false,
    state: "checks.checksIdle",
    unseeded: false,
    seedPath: null,
    confirmsQuit: false,
    quitConfirmationOpen: false,
    leaveFirmwareReconnect: jest.fn(),
    closeFirmwareHandover: jest.fn(),
    requestQuit: jest.fn(),
    continueSetup: jest.fn(),
    quitMachine: jest.fn(),
    leave: jest.fn(),
    leaveFinishedSetup: jest.fn(),
    dismissRestore: jest.fn(() => false),
    ...overrides,
  };
}

function makeEvent(type = "GO_BACK"): BackEvent {
  return { preventDefault: jest.fn(), data: { action: { type } } };
}

describe("showsUnseededSuccess", () => {
  it("should show the success once an unseeded setup is done on a restored seed", () => {
    expect(showsUnseededSuccess({ unseeded: true, state: "done", seedPath: null })).toBe(true);
    expect(
      showsUnseededSuccess({ unseeded: true, state: "done", seedPath: SeedPath.RestorePhrase }),
    ).toBe(true);
  });

  it("should not show it for a new seed, a seeded device or an unfinished setup", () => {
    expect(
      showsUnseededSuccess({ unseeded: true, state: "done", seedPath: SeedPath.NewSeed }),
    ).toBe(false);
    expect(showsUnseededSuccess({ unseeded: false, state: "done", seedPath: null })).toBe(false);
    expect(showsUnseededSuccess({ unseeded: true, state: "setup", seedPath: null })).toBe(false);
  });
});

describe("blockBack", () => {
  it("should let the user leave once leaving is allowed", () => {
    const event = makeEvent();
    const actions = makeActions({ allowLeave: true });

    blockBack(event, actions);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(actions.leave).not.toHaveBeenCalled();
  });

  it("should ignore navigation that is not a back action", () => {
    const event = makeEvent("NAVIGATE");

    blockBack(event, makeActions());

    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it("should close the Recover restore screen first", () => {
    const event = makeEvent();
    const actions = makeActions({ dismissRestore: jest.fn(() => true) });

    blockBack(event, actions);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(actions.quitMachine).not.toHaveBeenCalled();
    expect(actions.leave).not.toHaveBeenCalled();
  });

  it("should leave a finished unseeded setup for the portfolio", () => {
    const actions = makeActions({ unseeded: true, state: "done" });

    blockBack(makeEvent(), actions);

    expect(actions.leaveFinishedSetup).toHaveBeenCalled();
  });

  it("should stop the wait for the updated device", () => {
    const actions = makeActions({ state: awaitingSessionAfterFirmwareUpdateState });

    blockBack(makeEvent("POP"), actions);

    expect(actions.leaveFirmwareReconnect).toHaveBeenCalled();
  });

  it("should open and dismiss quit confirmation on Back during a pre-setup reconnect", () => {
    const actions = makeActions({
      state: awaitingSessionAfterFirmwareUpdateState,
      unseeded: true,
      resumingSetupChecks: true,
      confirmsQuit: true,
    });

    blockBack(makeEvent(), actions);
    expect(actions.requestQuit).toHaveBeenCalledTimes(1);
    blockBack(makeEvent(), { ...actions, quitConfirmationOpen: true });
    expect(actions.continueSetup).toHaveBeenCalledTimes(1);
    expect(actions.leaveFirmwareReconnect).not.toHaveBeenCalled();
  });

  it("should continue the setup when the quit confirmation is already open", () => {
    const actions = makeActions({ confirmsQuit: true, quitConfirmationOpen: true });

    blockBack(makeEvent(), actions);

    expect(actions.continueSetup).toHaveBeenCalled();
  });

  it("should close the firmware handover when the update is delegated", () => {
    const actions = makeActions({ state: delegatedState });

    blockBack(makeEvent(), actions);

    expect(actions.closeFirmwareHandover).toHaveBeenCalled();
  });

  it("should ask before quitting when leaving loses progress", () => {
    const actions = makeActions({ confirmsQuit: true });

    blockBack(makeEvent(), actions);

    expect(actions.requestQuit).toHaveBeenCalled();
    expect(actions.quitMachine).not.toHaveBeenCalled();
  });

  it("should quit the machine when leaving loses nothing", () => {
    const actions = makeActions();

    blockBack(makeEvent(), actions);

    expect(actions.quitMachine).toHaveBeenCalled();
  });

  it("should leave the session when there is no machine state", () => {
    const actions = makeActions({ state: null });

    blockBack(makeEvent(), actions);

    expect(actions.leave).toHaveBeenCalled();
  });

  it("should quit the machine whenever a machine state exists", () => {
    const actions = makeActions({ state: "awaitingSession" });

    blockBack(makeEvent(), actions);

    expect(actions.quitMachine).toHaveBeenCalled();
  });
});

describe("quitOrLeaveSession", () => {
  it("should ask before quitting a session that loses progress", () => {
    const actions = makeActions({ confirmsQuit: true });

    quitOrLeaveSession(actions);

    expect(actions.requestQuit).toHaveBeenCalled();
  });

  it("should quit a session that loses nothing", () => {
    const actions = makeActions();

    quitOrLeaveSession(actions);

    expect(actions.quitMachine).toHaveBeenCalled();
  });

  it("should leave when there is no machine state", () => {
    const actions = makeActions({ state: null });

    quitOrLeaveSession(actions);

    expect(actions.leave).toHaveBeenCalled();
  });
});

function makeQuit(overrides: Partial<Parameters<typeof setupQuit>[0]> = {}) {
  const handlers = {
    requestQuit: jest.fn(),
    leaveFirmwareReconnect: jest.fn(),
    closeFirmwareHandover: jest.fn(),
    quitMachine: jest.fn(),
  };
  const input = { confirmsQuit: false, liveState: null, state: null, ...handlers, ...overrides };
  return { quit: setupQuit(input), handlers };
}

describe("setupQuit", () => {
  it("should confirm before leaving a pre-setup firmware reconnect", () => {
    const { quit, handlers } = makeQuit({
      liveState: awaitingSessionAfterFirmwareUpdateState,
      resumingSetupChecks: true,
      confirmsQuit: true,
    });

    quit();

    expect(handlers.requestQuit).toHaveBeenCalledTimes(1);
    expect(handlers.leaveFirmwareReconnect).not.toHaveBeenCalled();
  });

  it("should stop the reconnect directly after setup even if the genuine verdict was reset", () => {
    const { quit, handlers } = makeQuit({
      liveState: awaitingSessionAfterFirmwareUpdateState,
      resumingSetupChecks: false,
      confirmsQuit: true,
    });

    quit();

    expect(handlers.leaveFirmwareReconnect).toHaveBeenCalled();
  });

  it("should ask first when leaving loses progress", () => {
    const { quit, handlers } = makeQuit({ confirmsQuit: true });

    quit();

    expect(handlers.requestQuit).toHaveBeenCalled();
  });

  it("should close the handover when only the held-back update is left", () => {
    const { quit, handlers } = makeQuit({ state: delegatedState });

    quit();

    expect(handlers.closeFirmwareHandover).toHaveBeenCalled();
  });

  it("should quit the machine otherwise", () => {
    const { quit, handlers } = makeQuit();

    quit();

    expect(handlers.quitMachine).toHaveBeenCalled();
  });
});

describe("leaveRules", () => {
  type Flat = Parameters<typeof leaveRules>[0];
  type Machine = Parameters<typeof leaveRules>[1];

  it("should ask before leaving an unseeded device mid setup", () => {
    const flat = { onboardedOnEntry: false } as Flat;
    const machine = {
      updateAfterSetup: false,
      isOnboarded: false,
      genuineVerdict: null,
      sessionId: "session",
    } as Machine;

    expect(leaveRules(flat, machine).confirmsQuit).toBe(true);
  });

  it("should ask before leaving a seeded device that did not pass the genuine check", () => {
    const flat = { onboardedOnEntry: true, verdictMatchesSession: false } as Flat;

    expect(leaveRules(flat, undefined).confirmsQuit).toBe(true);
  });

  it("should not ask once the genuine check of a seeded device passed", () => {
    const flat = { onboardedOnEntry: true, verdictMatchesSession: true } as Flat;

    expect(leaveRules(flat, undefined).confirmsQuit).toBe(false);
  });

  it("should not ask when the entry state is unknown", () => {
    expect(leaveRules(null, undefined)).toEqual({
      confirmsQuit: false,
      heldBackUpdatePending: false,
    });
  });

  it("should report the held-back update that still waits for an answer", () => {
    const flat = { onboardedOnEntry: false } as Flat;
    const machine = {
      updateAfterSetup: true,
      isOnboarded: true,
      firmware: null,
      genuineVerdict: null,
      sessionId: "session",
    } as Machine;

    expect(leaveRules(flat, machine).heldBackUpdatePending).toBe(true);
  });
});

describe("quitConfirmationWhileUnlocked", () => {
  const onContinue = jest.fn();
  const onLeave = jest.fn();

  it("should have no confirmation when leaving loses nothing", () => {
    expect(
      quitConfirmationWhileUnlocked(false, true, false, "Step", onContinue, onLeave),
    ).toBeNull();
  });

  it("should be open when asked and the device is not locked", () => {
    const model = quitConfirmationWhileUnlocked(true, true, false, "Step", onContinue, onLeave);

    expect(model).toEqual({ isOpen: true, stepName: "Step", onContinue, onLeave });
  });

  it("should stay closed and ignore Continue while the locked screen is held", () => {
    const model = quitConfirmationWhileUnlocked(true, true, true, "Step", onContinue, onLeave);

    model?.onContinue();

    expect(model?.isOpen).toBe(false);
    expect(onContinue).not.toHaveBeenCalled();
  });
});
