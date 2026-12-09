export const HEARTBEAT_INTERVAL_MS = 2_000;
export const CLOCK_JUMP_THRESHOLD_MS = 10_000;

export type CallTimerOptions = {
  now?: () => number;
  heartbeatIntervalMs?: number;
  clockJumpThresholdMs?: number;
};

const defaultNow = (): number => globalThis.performance?.now() ?? Date.now();

const unrefTimer = (handle: unknown): void => {
  if (
    typeof handle === "object" &&
    handle !== null &&
    "unref" in handle &&
    typeof (handle as { unref?: unknown }).unref === "function"
  ) {
    (handle as { unref: () => void }).unref();
  }
};

export function createCallTimer({
  now = defaultNow,
  heartbeatIntervalMs = HEARTBEAT_INTERVAL_MS,
  clockJumpThresholdMs = CLOCK_JUMP_THRESHOLD_MS,
}: CallTimerOptions = {}): () => () => number | undefined {
  let inFlight = 0;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let lastHeartbeat = 0;
  let lastClockJumpAt = -Infinity;

  const recordClockJump = (current: number): void => {
    if (current - lastHeartbeat > clockJumpThresholdMs) {
      lastClockJumpAt = current;
    }
    lastHeartbeat = current;
  };

  const startHeartbeat = (current: number): void => {
    lastHeartbeat = current;
    heartbeat = setInterval(() => recordClockJump(now()), heartbeatIntervalMs);
    unrefTimer(heartbeat);
  };

  const stopHeartbeat = (): void => {
    if (heartbeat !== undefined) {
      clearInterval(heartbeat);
      heartbeat = undefined;
    }
  };

  return () => {
    const startedAt = now();
    if (inFlight === 0) {
      startHeartbeat(startedAt);
    } else {
      recordClockJump(startedAt);
    }
    inFlight += 1;

    let stopped = false;
    return () => {
      if (stopped) return undefined;
      stopped = true;

      const endedAt = now();
      recordClockJump(endedAt);

      inFlight -= 1;
      if (inFlight === 0) {
        stopHeartbeat();
      }

      if (lastClockJumpAt > startedAt) {
        return undefined;
      }
      return Math.max(0, Math.round(endedAt - startedAt));
    };
  };
}
