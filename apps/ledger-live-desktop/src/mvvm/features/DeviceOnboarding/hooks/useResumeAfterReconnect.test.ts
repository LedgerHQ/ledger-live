import { renderHook } from "tests/testSetup";
import { useResumeAfterReconnect } from "./useResumeAfterReconnect";

function render(initial: { machineState: string | null; hasSession: boolean }) {
  const send = jest.fn();
  const props = { ...initial };
  const rendered = renderHook(() => useResumeAfterReconnect({ ...props, send }));
  const rerenderWith = (next: Partial<typeof props>) => {
    Object.assign(props, next);
    rendered.rerender(undefined);
  };
  return { send, rerenderWith };
}

describe("useResumeAfterReconnect", () => {
  it("sends SESSION_READY once the lost session is replaced", () => {
    const { send, rerenderWith } = render({ machineState: "awaitingSession", hasSession: false });
    expect(send).not.toHaveBeenCalled();

    rerenderWith({ hasSession: true });

    expect(send).toHaveBeenCalledWith({ type: "SESSION_READY" });
  });

  it("does not send it when the replacement session was lost again", () => {
    const { send } = render({ machineState: "awaitingSession", hasSession: false });

    expect(send).not.toHaveBeenCalled();
  });

  it.each(["readingState", "checks.firmwareUpdateDelegated", null])(
    "does nothing in the %s state",
    machineState => {
      const { send } = render({ machineState, hasSession: true });

      expect(send).not.toHaveBeenCalled();
    },
  );
});
