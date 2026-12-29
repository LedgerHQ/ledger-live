import { AccountDataRouterMissingError } from "./errors";
import {
  createAccountDataRouter,
  type AccountDataRouter,
  type AccountDataRouterOptions,
  type AddAccountDataSourceOptions,
} from "./router";
import type { AccountDataSource } from "./source";
import type { AccountDataKind } from "@domain/entity-account-data";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import { computeAccountUUID } from "@domain/entity-account/descriptor";

/** The router, and the reads in flight by request id, so a dispatch can wait for one it did not start. */
export type AccountDataRuntime = {
  router: AccountDataRouter;
  inflight: Map<string, Promise<void>>;
  /** Strictly increasing per store: of two reads, the one started last has the higher revision, whatever the clock does. */
  nextRevision: () => number;
};

function revisionCounter(): () => number {
  let last = 0;
  return () => ++last;
}

/** This package's slice of the thunk `extraArgument`. */
export type AccountDataExtra = { accountData: AccountDataRuntime };

/** The app's ranked sources, as a router to spread into the thunk `extraArgument`. */
export function accountDataExtra(
  sources: readonly AccountDataSource[],
  options?: AccountDataRouterOptions,
): AccountDataExtra {
  return {
    accountData: {
      router: createAccountDataRouter(sources, options),
      inflight: new Map(),
      nextRevision: revisionCounter(),
    },
  };
}

function isAccountDataExtra(extra: unknown): extra is AccountDataExtra {
  if (typeof extra !== "object" || extra === null || !("accountData" in extra)) return false;
  const { accountData } = extra;
  return (
    typeof accountData === "object" &&
    accountData !== null &&
    "router" in accountData &&
    "inflight" in accountData &&
    accountData.inflight instanceof Map
  );
}

export function getAccountDataRuntime(extra: unknown): AccountDataRuntime {
  if (!isAccountDataExtra(extra)) throw new AccountDataRouterMissingError();
  return extra.accountData;
}

/** Adds a source to the store's router at runtime (see `AccountDataRouter.addSource`); returns its remover. */
export const addAccountDataSource =
  (source: AccountDataSource, options?: AddAccountDataSourceOptions) =>
  (_dispatch: unknown, _getState: unknown, extra: unknown): (() => void) =>
    getAccountDataRuntime(extra).router.addSource(source, options);

export const subscribeToAccountData =
  (kind: AccountDataKind, descriptor: AccountDescriptor, onChange: () => void) =>
  (_dispatch: unknown, _getState: unknown, extra: unknown) => {
    const target = { descriptor, accountUUID: computeAccountUUID(descriptor) };
    const sources = getAccountDataRuntime(extra).router.sourcesFor(descriptor);
    const subscriptions = sources.flatMap(source => {
      const subscribe = source.subscribe?.[kind];
      return subscribe && source.supports(descriptor, kind) ? [subscribe(target, onChange)] : [];
    });
    return () => subscriptions.forEach(unsubscribe => unsubscribe());
  };
