/**
 * Runs `fn` with only the SIGINT listeners it adds, so a `process.emit("SIGINT")` reaches the CLI
 * run as Ctrl+C would, and no other file's listener (e.g. one that exits the process).
 */
export async function withOwnSigint<T>(fn: () => Promise<T>): Promise<T> {
  const otherListeners = process.rawListeners("SIGINT") as NodeJS.SignalsListener[];
  process.removeAllListeners("SIGINT");
  let result: T;
  let leaked = 0;
  try {
    result = await fn();
    leaked = process.listenerCount("SIGINT");
  } finally {
    process.removeAllListeners("SIGINT");
    for (const listener of otherListeners) process.on("SIGINT", listener);
  }
  if (leaked > 0) {
    throw new Error(`withOwnSigint: ${leaked} SIGINT listener(s) leaked`);
  }
  return result;
}
