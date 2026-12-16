import type { AgentDeviceSession } from "../ports/agentTrustchain";

/** How long a device step may write after it started, whatever expiry the agent signed. */
export const DEVICE_STEP_WINDOW_MS = 10 * 60 * 1000;

// The SDK sends a write only once the device step that signed it ended, so the check there
// stops a write the user approved too late or after leaving, and nothing is sent after that
// stop. A step that never reached the device, or that the user refused, signed nothing.
export function watchDevice(session: AgentDeviceSession, assertWritable: () => void) {
  let reached = false;
  let stopped = false;
  const { callbacks } = session;
  return {
    reachedDevice: () => reached,
    nothingCommitted: (error: unknown) => !reached || stopped || isRefusedOnDevice(error),
    session: {
      ...session,
      callbacks: {
        ...callbacks,
        onStartRequestUserInteraction: () => {
          reached = true;
          callbacks?.onStartRequestUserInteraction?.();
        },
        onEndRequestUserInteraction: () => {
          callbacks?.onEndRequestUserInteraction?.();
          try {
            assertWritable();
          } catch (error) {
            stopped = true;
            throw error;
          }
        },
      },
    },
  };
}

function isRefusedOnDevice(error: unknown): boolean {
  return error instanceof Error && error.name === "UserRefusedOnDevice";
}
