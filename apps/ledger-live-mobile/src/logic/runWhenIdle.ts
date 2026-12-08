const IDLE_STARVATION_CAP_MS = 1000;

export function runWhenIdle(task: () => void): () => void {
  const idleHandle = requestIdleCallback(() => task(), { timeout: IDLE_STARVATION_CAP_MS });

  return () => cancelIdleCallback(idleHandle);
}
