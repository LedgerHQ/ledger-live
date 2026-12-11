import { useEffect } from "react";
import type { HostOnboardingEvent, SendableOnboardingEvent } from "./host";

type UseResumeAfterReconnectInput = {
  sendableEvents: readonly SendableOnboardingEvent[];
  /** False once the replacement session was lost again, even while the machine still offers the event. */
  hasSession: boolean;
  send: (event: HostOnboardingEvent) => void;
};

/** Sends SESSION_READY once the machine can take it and the replacement session is still there. */
export function useResumeAfterReconnect({
  sendableEvents,
  hasSession,
  send,
}: UseResumeAfterReconnectInput) {
  const sessionReady = sendableEvents.some(({ event }) => event.type === "SESSION_READY");

  useEffect(() => {
    if (sessionReady && hasSession) send({ type: "SESSION_READY" });
  }, [hasSession, send, sessionReady]);
}
