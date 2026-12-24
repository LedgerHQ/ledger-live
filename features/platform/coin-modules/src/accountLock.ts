import type { AccountUUID } from "@domain/entity-account";

export type AccountLock = {
  run<T>(accountUUID: AccountUUID, task: () => Promise<T>): Promise<T>;
};

const ignore = () => undefined;

/** Runs the tasks of one account in call order. Not reentrant: a task waiting for its own account never ends. */
export function createAccountLock(): AccountLock {
  const tails = new Map<AccountUUID, Promise<void>>();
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
