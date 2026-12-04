/**
 * @jest-environment jsdom
 */
import { renderHook } from "@testing-library/react";
import type { SendableOnboardingEvent } from "./host";
import { useResumeAfterReconnect } from "./useResumeAfterReconnect";

const sessionReady: SendableOnboardingEvent = { event: { type: "SESSION_READY" } };
const quit: SendableOnboardingEvent = { event: { type: "QUIT" } };

function renderResume(initial: readonly SendableOnboardingEvent[]) {
  const send = jest.fn();
  const rendered = renderHook(
    ({ sendableEvents }) => useResumeAfterReconnect({ sendableEvents, send }),
    { initialProps: { sendableEvents: initial } },
  );
  return {
    send,
    rerenderWith: (sendableEvents: readonly SendableOnboardingEvent[]) =>
      rendered.rerender({ sendableEvents }),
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

  it("does nothing when the machine cannot take it", () => {
    const { send } = renderResume([quit]);

    expect(send).not.toHaveBeenCalled();
  });
});
