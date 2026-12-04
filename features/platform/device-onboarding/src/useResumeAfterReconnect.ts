import { useEffect } from "react";
import type { HostOnboardingEvent, SendableOnboardingEvent } from "./host";

type UseResumeAfterReconnectInput = {
  sendableEvents: readonly SendableOnboardingEvent[];
  send: (event: HostOnboardingEvent) => void;
};

/** Sends SESSION_READY as soon as the machine can take it, which is once a lost session is replaced. */
export function useResumeAfterReconnect({ sendableEvents, send }: UseResumeAfterReconnectInput) {
  const sessionReady = sendableEvents.some(({ event }) => event.type === "SESSION_READY");

  useEffect(() => {
    if (sessionReady) send({ type: "SESSION_READY" });
  }, [send, sessionReady]);
}
