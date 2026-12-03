/**
 * @jest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import {
  useFirmwareUpdateHandover,
  type FirmwareUpdateFlowHandlers,
  type LatestFirmware,
} from "./useFirmwareUpdateHandover";

type Update = { version: string };

const delegated = "checks.firmwareUpdateDelegated";
const update: Update = { version: "2.0.0" };
const available: LatestFirmware<Update> = { status: "available", update };
const pending: LatestFirmware<Update> = { status: "pending" };

type Props = {
  machineState: string | null;
  currentSessionId: string | null;
  hasDevice: boolean;
  latestFirmware: LatestFirmware<Update>;
};

function renderHandover(initial: Partial<Props> = {}) {
  const send = jest.fn();
  const onReconnectRequired = jest.fn();
  const opened: FirmwareUpdateFlowHandlers[] = [];
  const openFirmwareUpdate = jest.fn((_update: Update, handlers: FirmwareUpdateFlowHandlers) => {
    opened.push(handlers);
  });
  const rendered = renderHook(
    (props: Props) =>
      useFirmwareUpdateHandover({
        ...props,
        send,
        onReconnectRequired,
        openFirmwareUpdate,
      }),
    {
      initialProps: {
        machineState: delegated,
        currentSessionId: "session-1",
        hasDevice: true,
        latestFirmware: pending,
        ...initial,
      },
    },
  );
  return { ...rendered, send, onReconnectRequired, openFirmwareUpdate, opened };
}

function renderWithProps(initial: Partial<Props> = {}) {
  let current: Props = {
    machineState: delegated,
    currentSessionId: "session-1",
    hasDevice: true,
    latestFirmware: pending,
    ...initial,
  };
  const harness = renderHandover(initial);
  const rerenderWith = (next: Partial<Props>) => {
    current = { ...current, ...next };
    harness.rerender(current);
  };
  return { ...harness, rerenderWith };
}

function openedFlow(initial: Partial<Props> = {}) {
  const harness = renderWithProps(initial);
  harness.rerenderWith({ latestFirmware: available });
  return { ...harness, flow: harness.opened[0] };
}

describe("useFirmwareUpdateHandover", () => {
  it("opens the update flow with the update once a fresh result is available", () => {
    const { rerenderWith: change, openFirmwareUpdate, send } = renderWithProps();

    change({ latestFirmware: available });

    expect(openFirmwareUpdate).toHaveBeenCalledWith(update, expect.any(Object));
    expect(send).not.toHaveBeenCalled();
  });

  it("opens the update flow when the update was delegated after setup", () => {
    const { rerenderWith: change, openFirmwareUpdate } = renderWithProps({
      machineState: "postSetupFirmware.firmwareUpdateDelegated",
    });

    change({ latestFirmware: available });

    expect(openFirmwareUpdate).toHaveBeenCalledTimes(1);
  });

  it("ignores a result that was there before the check started", () => {
    const { openFirmwareUpdate } = renderWithProps({ latestFirmware: available });

    expect(openFirmwareUpdate).not.toHaveBeenCalled();
  });

  it("waits for the device before opening the update flow", () => {
    const { rerenderWith: change, openFirmwareUpdate } = renderWithProps({ hasDevice: false });

    change({ latestFirmware: available });
    expect(openFirmwareUpdate).not.toHaveBeenCalled();

    change({ hasDevice: true });
    expect(openFirmwareUpdate).toHaveBeenCalledTimes(1);
  });

  it("opens the update flow only once", () => {
    const { rerenderWith: change, openFirmwareUpdate } = renderWithProps();

    change({ latestFirmware: available });
    change({ currentSessionId: "session-2" });

    expect(openFirmwareUpdate).toHaveBeenCalledTimes(1);
  });

  it("does not open anything outside the delegated state", () => {
    const { rerenderWith: change, openFirmwareUpdate } = renderWithProps({
      machineState: "checks.firmwareCheck",
    });

    change({ latestFirmware: available });

    expect(openFirmwareUpdate).not.toHaveBeenCalled();
  });

  it("closes the handover with neverOpened when no update can be shown", () => {
    const { rerenderWith: change, send } = renderWithProps();

    change({ latestFirmware: { status: "unavailable" } });

    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "neverOpened",
    });
  });

  it("asks for a reconnection instead when no update can be shown and the session is gone", () => {
    const {
      rerenderWith: change,
      send,
      onReconnectRequired,
    } = renderWithProps({
      currentSessionId: null,
    });

    change({ latestFirmware: { status: "unavailable" } });

    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: false });
    expect(send).not.toHaveBeenCalled();
  });

  it("closes the handover with neverOpened before the update flow opened, and only once", () => {
    const { result, send } = renderWithProps();

    act(() => result.current.close());
    act(() => result.current.close());

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "neverOpened",
    });
  });

  it("closes the handover with userClosed once the update flow opened", () => {
    const { result, send } = openedFlow();

    act(() => result.current.close());

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
  });

  describe("when the user leaves the update flow", () => {
    it("asks for a reconnection when the update ran and the session is gone", () => {
      const { flow, onReconnectRequired, send } = openedFlow({ currentSessionId: null });

      act(() => flow.onLeaveUpdateFlow({ updated: true }));

      expect(onReconnectRequired).toHaveBeenCalledTimes(1);
      expect(onReconnectRequired).toHaveBeenCalledWith({ updated: true });
      expect(send).not.toHaveBeenCalled();
      expect(send).not.toHaveBeenCalled();
    });

    it("asks for a reconnection when the update completed, whatever the session", () => {
      const { flow, onReconnectRequired } = openedFlow();

      act(() => flow.onLeaveUpdateFlow({ updated: true }));

      expect(onReconnectRequired).toHaveBeenCalledTimes(1);
      expect(onReconnectRequired).toHaveBeenCalledWith({ updated: true });
    });

    it("reports that no update ran when the user left and the session is gone", () => {
      const { flow, onReconnectRequired } = openedFlow({ currentSessionId: null });

      act(() => flow.onLeaveUpdateFlow({ updated: false }));

      expect(onReconnectRequired).toHaveBeenCalledWith({ updated: false });
    });

    it("closes the handover with userClosed when the user left without updating", () => {
      const { flow, send, onReconnectRequired } = openedFlow();

      act(() => flow.onLeaveUpdateFlow({ updated: false }));

      expect(send).toHaveBeenCalledWith({
        type: "FIRMWARE_UPDATE_FLOW_CLOSED",
        reason: "userClosed",
      });
      expect(onReconnectRequired).not.toHaveBeenCalled();
    });

    it("runs the host's leave step before it decides, and only for the first return", () => {
      const { flow, send } = openedFlow();
      const leave = jest.fn(() => expect(send).not.toHaveBeenCalled());

      act(() => flow.onLeaveUpdateFlow({ updated: false }, leave));
      act(() => flow.onLeaveUpdateFlow({ updated: false }, leave));

      expect(leave).toHaveBeenCalledTimes(1);
    });

    it("closes the handover when the screen gets the focus back with the session alive", () => {
      const { flow, send } = openedFlow();

      act(() => flow.onRefocus());

      expect(send).toHaveBeenCalledWith({
        type: "FIRMWARE_UPDATE_FLOW_CLOSED",
        reason: "userClosed",
      });
    });

    it("asks for a reconnection when the screen gets the focus back and the session is gone", () => {
      const { flow, onReconnectRequired } = openedFlow({ currentSessionId: null });

      act(() => flow.onRefocus());

      expect(onReconnectRequired).toHaveBeenCalledTimes(1);
      expect(onReconnectRequired).toHaveBeenCalledWith({ updated: false });
    });

    it("ignores the focus once the update flow has already returned", () => {
      const { flow, send } = openedFlow();
      act(() => flow.onLeaveUpdateFlow({ updated: false }));
      send.mockClear();

      act(() => flow.onRefocus());

      expect(send).not.toHaveBeenCalled();
    });

    it("ignores the focus when the machine left the delegated state", () => {
      const { flow, send, rerenderWith: change } = openedFlow();
      change({ machineState: "checks.firmwareCheck" });

      act(() => flow.onRefocus());

      expect(send).not.toHaveBeenCalled();
    });
  });
});
