export type AccountLock = {
  run<T>(accountUUID: string, task: () => Promise<T>): Promise<T>;
};

const ignore = () => undefined;

/** Runs the tasks of one account one after the other, in call order; other accounts run in parallel. */
export function createAccountLock(): AccountLock {
  const tails = new Map<string, Promise<void>>();
  return {
    run(accountUUID, task) {
      const previous = tails.get(accountUUID) ?? Promise.resolve();
      const result = previous.then(task);
      const settled = result.then(ignore, ignore);
      tails.set(accountUUID, settled);
      void settled.then(() => {
        if (tails.get(accountUUID) === settled) tails.delete(accountUUID);
      });
      return result;
    },
  };
}
