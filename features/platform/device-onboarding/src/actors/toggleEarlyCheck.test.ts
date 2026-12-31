import {
  ApduResponse,
  CommandResultFactory,
  isSuccessCommandResult,
  type CommandResult,
  type DeviceManagementKit,
} from "@ledgerhq/device-management-kit";
import {
  EarlyCheckToggle,
  ToggleEarlyCheckCommand,
  type ToggleEarlyCheckErrorCode,
} from "../device/toggleEarlyCheckCommand";
import { runActor, settle } from "../__tests__/actorHarness";
import { createFakeCommandDmk } from "../tests/fakeDmk";
import {
  pendingEarlyCheckExit,
  sendEarlyCheckExit,
  toggleEarlyCheck,
  type ToggleEarlyCheckEvent,
} from "./toggleEarlyCheck";

describe("toggleEarlyCheck", () => {
  it.each([
    ["entering", EarlyCheckToggle.Enter, 0x00],
    ["leaving", EarlyCheckToggle.Exit, 0x01],
  ])("sends the %s command", async (_, toggle, expectedP2) => {
    const { dmk, sendCommand } = createFakeCommandDmk([CommandResultFactory({ data: undefined })]);
    const { received, stop } = start(dmk, toggle);

    await settle();

    expect(sendCommand.mock.calls[0][0].command.getApdu().p2).toBe(expectedP2);
    expect(received).toEqual([{ type: "EARLY_CHECK_TOGGLED" }]);
    stop();
  });

  it.each([
    ["the device left the welcome step", 0x69, 0x82],
    ["the firmware does not know the APDU", 0x67, 0x00],
    ["the status code is unexpected", 0x6e, 0x00],
  ])("carries on when %s", async (_, first, second) => {
    const refusal = deviceRefuses(first, second);
    const { dmk } = createFakeCommandDmk([refusal]);
    const { received, stop } = start(dmk);

    await settle();

    if (isSuccessCommandResult(refusal)) {
      throw new Error("the refusal fixture answered with success");
    }

    expect(received).toEqual([{ type: "EARLY_CHECK_UNAVAILABLE", output: refusal.error }]);
    stop();
  });

  it("carries on when the transport fails", async () => {
    const error = new Error("transport failed");
    const { dmk } = createFakeCommandDmk([{ throws: error }]);
    const { received, stop } = start(dmk);

    await settle();

    expect(received).toEqual([{ type: "EARLY_CHECK_UNAVAILABLE", output: error }]);
    stop();
  });

  it("does not retry a failure", async () => {
    const { dmk, sendCommand } = createFakeCommandDmk([{ throws: new Error("transport failed") }]);
    const { stop } = start(dmk);

    await settle();

    expect(sendCommand).toHaveBeenCalledTimes(1);
    stop();
  });

  it("reports nothing once the actor is stopped", async () => {
    const { dmk } = createFakeCommandDmk([CommandResultFactory({ data: undefined })]);
    const { received, stop } = start(dmk);

    stop();
    await settle();

    expect(received).toEqual([]);
  });
});

describe("sendEarlyCheckExit", () => {
  const accepted: CommandResult<void, ToggleEarlyCheckErrorCode> = CommandResultFactory({
    data: undefined,
  });
  const busy = { throws: { _tag: "AlreadySendingApduError" } };

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each([
    ["the transport rejects a second command", busy],
    ["the USB transport is busy", { throws: { _tag: "DeviceBusyError" } }],
    ["the device answers that a request is pending", deviceRefuses(0x69, 0x01)],
  ])("sends it again when %s", async (_, rejection) => {
    const { dmk, sendCommand } = createFakeCommandDmk<void, ToggleEarlyCheckErrorCode>([
      rejection,
      accepted,
    ]);

    sendEarlyCheckExit(dmk, "busy-then-free");
    await jest.advanceTimersByTimeAsync(1_000);

    expect(sendCommand).toHaveBeenCalledTimes(2);
    expect(pendingEarlyCheckExit("busy-then-free")).toBeUndefined();
  });

  it("gives up after one minute on a device that stays busy", async () => {
    const { dmk, sendCommand } = createFakeCommandDmk([busy]);

    sendEarlyCheckExit(dmk, "always-busy");
    await jest.advanceTimersByTimeAsync(60_000);
    const sent = sendCommand.mock.calls.length;
    await jest.advanceTimersByTimeAsync(60_000);

    expect(sendCommand).toHaveBeenCalledTimes(sent);
    expect(pendingEarlyCheckExit("always-busy")).toBeUndefined();
  });

  it("stops retrying once the early check is entered again", async () => {
    const { dmk, sendCommand } = createFakeCommandDmk([busy, accepted]);

    sendEarlyCheckExit(dmk, "session");
    const { stop } = start(dmk);
    await jest.advanceTimersByTimeAsync(60_000);

    expect(sendCommand.mock.calls.map(([{ command }]) => command.getApdu().p2)).toEqual([
      EarlyCheckToggle.Exit,
      EarlyCheckToggle.Enter,
    ]);
    stop();
  });
});

function deviceRefuses(...statusCode: number[]): CommandResult<void, ToggleEarlyCheckErrorCode> {
  return new ToggleEarlyCheckCommand(EarlyCheckToggle.Enter).parseResponse(
    new ApduResponse({ statusCode: Uint8Array.from(statusCode), data: new Uint8Array() }),
  );
}

function start(dmk: DeviceManagementKit, toggle: EarlyCheckToggle = EarlyCheckToggle.Enter) {
  return runActor<ToggleEarlyCheckEvent>(toggleEarlyCheck, { dmk, sessionId: "session", toggle });
}
