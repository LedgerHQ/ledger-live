import { onboardingButtons } from "@features/platform-device-onboarding-analytics";
import { toChecksScreenProps, type ChecksScreenPropsInput } from "./checksScreenProps";

function make(overrides: Partial<ChecksScreenPropsInput> = {}) {
  const send = jest.fn();
  const trackClick = jest.fn();
  const onUpdateAccepted = jest.fn();
  const onQuit = jest.fn();
  const screensFor = jest.fn(() => []);
  const props = toChecksScreenProps({
    machineState: "checks.checksIdle",
    screenState: "idle",
    genuineFailureKind: null,
    inChecksPhase: true,
    firmwareVersion: "2.0.0",
    availableFirmwareVersion: null,
    firmwareUpToDate: false,
    suspendSheets: false,
    updateAfterSetup: false,
    tracking: { funnelProps: null, trackClick, screensFor },
    send,
    onUpdateAccepted,
    onQuit,
    ...overrides,
  });
  return { props, send, trackClick, onUpdateAccepted, onQuit, screensFor };
}

describe("toChecksScreenProps", () => {
  it("shows the screen state and the plain flags it was given", () => {
    const { props } = make({
      screenState: "checking",
      firmwareUpToDate: true,
      suspendSheets: true,
      updateAfterSetup: true,
    });

    expect(props).toMatchObject({
      state: "checking",
      firmwareUpToDate: true,
      suspendSheets: true,
      updateAfterSetup: true,
    });
  });

  it("reports the genuine failure kind of a failed genuine check", () => {
    const { props } = make({
      machineState: "checks.genuineFailed",
      genuineFailureKind: "GENUINE_CHECK_REFUSED",
    });

    expect(props.error).toEqual({ kind: "declined" });
  });

  it("reports no error while the checks are healthy", () => {
    expect(make().props.error).toBeNull();
  });

  it("offers the available update during the checks phase", () => {
    const { props } = make({ availableFirmwareVersion: "2.1.0" });

    expect(props.update).toEqual({ current: "2.0.0", available: "2.1.0" });
  });

  it("offers no update outside of the checks phase", () => {
    const { props } = make({ availableFirmwareVersion: "2.1.0", inChecksPhase: false });

    expect(props.update).toBeNull();
  });

  it("tracks the initiation click before it starts the genuine check", () => {
    const calls: string[] = [];
    const { props } = make({
      send: event => calls.push((event as { type: string }).type),
      tracking: {
        funnelProps: null,
        trackClick: button => calls.push(button),
        screensFor: () => [],
      },
    });

    props.onStart();

    expect(calls).toEqual([onboardingButtons.initiateGenuineCheck, "RETRY"]);
  });

  it("tracks the skip click before it declines the update", () => {
    const { props, send, trackClick } = make();

    props.onDeclineUpdate();

    expect(trackClick).toHaveBeenCalledWith(onboardingButtons.skipUpdate);
    expect(send).toHaveBeenCalledWith({ type: "USER_DECLINE" });
  });

  it("tracks the continue click and tells the host the update was accepted", () => {
    const { props, trackClick, onUpdateAccepted } = make();

    props.onUpdatePressed?.();

    expect(trackClick).toHaveBeenCalledWith(onboardingButtons.continue);
    expect(onUpdateAccepted).toHaveBeenCalledTimes(1);
  });

  it("tracks the install and the update sheet close clicks", () => {
    const { props, trackClick } = make();

    props.onInstallUpdate?.();
    props.onUpdateSheetClosed?.();

    expect(trackClick.mock.calls).toEqual([
      [onboardingButtons.installUpdate],
      [onboardingButtons.close],
    ]);
  });

  it("tracks the close click without quitting", () => {
    const { props, trackClick, onQuit } = make();

    props.onClosePressed?.();

    expect(trackClick).toHaveBeenCalledWith(onboardingButtons.close);
    expect(onQuit).not.toHaveBeenCalled();
  });

  it("gives the success screen a continue only once the checks succeeded", () => {
    expect(make().props.onContinue).toBeUndefined();

    const { props, send, trackClick } = make({
      machineState: "checks.checksSucceeded",
      screenState: "succeeded",
    });
    props.onContinue?.();

    expect(trackClick).toHaveBeenCalledWith(onboardingButtons.continue);
    expect(send).toHaveBeenCalledWith({ type: "CONTINUE" });
  });

  it("lets a held-back update skip its failed firmware check", () => {
    const failed = { machineState: "checks.firmwareCheckFailed" };
    expect(make({ ...failed, updateAfterSetup: false }).props.onSkipFirmwareCheck).toBeUndefined();
    expect(
      make({ machineState: "checks.checksIdle", updateAfterSetup: true }).props.onSkipFirmwareCheck,
    ).toBeUndefined();

    const { props, send } = make({ ...failed, updateAfterSetup: true });
    props.onSkipFirmwareCheck?.();

    expect(send).toHaveBeenCalledWith({ type: "SKIP" });
  });

  it("hands the host quit and the tracking to the screen as they are", () => {
    const { props, onQuit, screensFor } = make();

    expect(props.onQuit).toBe(onQuit);
    expect(props.screensFor).toBe(screensFor);
    expect(props.funnelProps).toBeNull();
  });
});
