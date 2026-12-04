import { toChecksHandlers } from "./checksHandlers";

function make(
  machineState: string | null,
  extra: Partial<Parameters<typeof toChecksHandlers>[0]> = {},
) {
  const send = jest.fn();
  return { send, handlers: toChecksHandlers({ machineState, send, ...extra }) };
}

describe("toChecksHandlers", () => {
  it("should retry the checks from the idle state when the user starts", () => {
    const { send, handlers } = make("checks.checksIdle");

    handlers.onStart();

    expect(send).toHaveBeenCalledWith({ type: "RETRY" });
  });

  it("should continue the checks from any other state when the user starts", () => {
    const { send, handlers } = make("checks.checksFailed");

    handlers.onStart();

    expect(send).toHaveBeenCalledWith({ type: "CONTINUE" });
  });

  it("should send the click of the seeded funnel before the start event", () => {
    const calls: string[] = [];
    const { handlers } = make("checks.checksIdle", {
      beforeStart: () => calls.push("click"),
      send: event => calls.push((event as { type: string }).type),
    });

    handlers.onStart();

    expect(calls).toEqual(["click", "RETRY"]);
  });

  it("should send the click of the seeded funnel before declining the update", () => {
    const calls: string[] = [];
    const { handlers } = make(null, {
      beforeDeclineUpdate: () => calls.push("click"),
      send: event => calls.push((event as { type: string }).type),
    });

    handlers.onDeclineUpdate();

    expect(calls).toEqual(["click", "USER_DECLINE"]);
  });

  it("should map the other buttons to their event", () => {
    const { send, handlers } = make(null);

    handlers.onRetry();
    handlers.onCloseSheet();
    handlers.onAcceptUpdate();

    expect(send.mock.calls.map(([event]) => event.type)).toEqual(["RETRY", "CLOSE", "USER_ACCEPT"]);
  });
});
