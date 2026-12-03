import { useEffect } from "react";
import type { HostOnboardingEvent } from "@features/platform-device-onboarding";

type UseResumeAfterReconnectInput = {
  machineState: string | null;
  /** Null once the session was lost, and set again when the replacement session is watched. */
  hasSession: boolean;
  send: (event: HostOnboardingEvent) => void;
};

/** The machine waits for the host's SESSION_READY once a lost session has been replaced. */
export function useResumeAfterReconnect({
  machineState,
  hasSession,
  send,
}: UseResumeAfterReconnectInput) {
  useEffect(() => {
    if (machineState === "awaitingSession" && hasSession) send({ type: "SESSION_READY" });
  }, [hasSession, machineState, send]);
}
