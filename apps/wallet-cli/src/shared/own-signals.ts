const SIGNALS = ["SIGINT", "SIGTERM"] as const;

/** The other listeners (USB exit hooks, bunli, spinner) kill the process or replace its exit code. */
export async function withOwnSignals<T>(onSignal: () => void, fn: () => Promise<T>): Promise<T> {
  const others = SIGNALS.map(signal => process.listeners(signal));
  const release = () => {
    for (const signal of SIGNALS) process.off(signal, own);
  };
  const own = () => {
    release();
    onSignal();
  };
  // Add before removing, here and below: a signal with no listener kills the process.
  SIGNALS.forEach((signal, i) => {
    process.on(signal, own);
    for (const listener of others[i]) process.off(signal, listener);
  });
  try {
    return await fn();
  } finally {
    SIGNALS.forEach((signal, i) => {
      // Bun doesn't tell `once` listeners apart, so they come back as permanent.
      for (const listener of others[i]) process.on(signal, listener);
    });
    release();
  }
}
