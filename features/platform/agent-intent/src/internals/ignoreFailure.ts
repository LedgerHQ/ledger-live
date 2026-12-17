/** Runs a best-effort write, ignoring a rejection and a store that throws before it returns one. */
export async function ignoreFailure(write: () => Promise<unknown>): Promise<void> {
  await Promise.resolve()
    .then(write)
    .catch(() => undefined);
}
