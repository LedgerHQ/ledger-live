import type { AgentDeviceSession } from "../ports/agentTrustchain";

/** How long a device step may write after it started, whatever expiry the agent signed. */
export const DEVICE_STEP_WINDOW_MS = 10 * 60 * 1000;

// The SDK reads before each device prompt and sends a write only once the prompt that signed it
// ended, so a check at both ends stops a prompt after a deadline or a close, and a write the user
// approved too late or after leaving; nothing is sent after such a stop. A step that never
// reached the device, or that the user refused, signed nothing.
export function watchDevice(session: AgentDeviceSession, assertWritable: () => void) {
  let reached = false;
  let stopped = false;
  const { callbacks } = session;
  const assertOrStop = () => {
    try {
      assertWritable();
    } catch (error) {
      stopped = true;
      throw error;
    }
  };
  return {
    reachedDevice: () => reached,
    nothingCommitted: (error: unknown) => !reached || stopped || isRefusedOnDevice(error),
    session: {
      ...session,
      callbacks: {
        ...callbacks,
        // Before the app's callback and the device: an earlier prompt, such as the device login,
        // may have marked the step reached.
        onStartRequestUserInteraction: () => {
          assertOrStop();
          reached = true;
          callbacks?.onStartRequestUserInteraction?.();
        },
        onEndRequestUserInteraction: () => {
          callbacks?.onEndRequestUserInteraction?.();
          assertOrStop();
        },
      },
    },
  };
}

function isRefusedOnDevice(error: unknown): boolean {
  return error instanceof Error && error.name === "UserRefusedOnDevice";
}
