/**
 * @jest-environment jsdom
 */
import { renderHook } from "@testing-library/react";
import type { SendableOnboardingEvent } from "./host";
import { useResumeAfterReconnect } from "./useResumeAfterReconnect";

const sessionReady: SendableOnboardingEvent = { event: { type: "SESSION_READY" } };
const quit: SendableOnboardingEvent = { event: { type: "QUIT" } };

function renderResume(initial: readonly SendableOnboardingEvent[], initialHasSession = true) {
  const send = jest.fn();
  const rendered = renderHook(
    ({ sendableEvents, hasSession }) =>
      useResumeAfterReconnect({ sendableEvents, hasSession, send }),
    { initialProps: { sendableEvents: initial, hasSession: initialHasSession } },
  );
  return {
    send,
    rerenderWith: (sendableEvents: readonly SendableOnboardingEvent[], hasSession = true) =>
      rendered.rerender({ sendableEvents, hasSession }),
  };
}

describe("useResumeAfterReconnect", () => {
  it("sends SESSION_READY once the machine can take it", () => {
    const { send, rerenderWith } = renderResume([quit]);
    expect(send).not.toHaveBeenCalled();

    rerenderWith([sessionReady, quit]);

    expect(send).toHaveBeenCalledWith({ type: "SESSION_READY" });
  });

  it("sends it once while the machine keeps offering it", () => {
    const { send, rerenderWith } = renderResume([sessionReady]);

    rerenderWith([sessionReady, quit]);

    expect(send).toHaveBeenCalledTimes(1);
  });

  it("does not send it when the replacement session was lost again", () => {
    const { send } = renderResume([sessionReady, quit], false);

    expect(send).not.toHaveBeenCalled();
  });

  it("sends it once the lost replacement session is replaced in turn", () => {
    const { send, rerenderWith } = renderResume([sessionReady], false);

    rerenderWith([sessionReady], true);

    expect(send).toHaveBeenCalledTimes(1);
  });

  it("does nothing when the machine cannot take it", () => {
    const { send } = renderResume([quit]);

    expect(send).not.toHaveBeenCalled();
  });
});
