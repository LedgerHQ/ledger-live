import type { Operation, TokenAccount } from "@ledgerhq/types-live";
import { getCardanoAccountFixture } from "./fixtures/accounts";
import { postSyncPatch } from "./postSyncPatch";

const MINUTE = 60 * 1000;
const NOW = new Date("2026-12-22T12:00:00.000Z");

const operation = (hash: string, ageInMinutes: number) =>
  ({ hash, date: new Date(NOW.getTime() - ageInMinutes * MINUTE) }) as Operation;

const accountWith = (
  pendingOperations: Operation[],
  operations: Operation[] = [],
  tokenPendingOperations: Operation[] = [],
) => ({
  ...getCardanoAccountFixture({ delegation: undefined }),
  pendingOperations,
  operations,
  subAccounts: [
    { id: "token", operations: [], pendingOperations: tokenPendingOperations },
  ] as unknown as TokenAccount[],
});

describe("postSyncPatch", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("keeps a pending operation that the framework dropped while it can still confirm", () => {
    const pending = operation("sent", 119);

    const { pendingOperations } = postSyncPatch(accountWith([pending]), accountWith([]));

    expect(pendingOperations).toEqual([pending]);
  });

  it("drops a pending operation once it is in the history", () => {
    const { pendingOperations } = postSyncPatch(
      accountWith([operation("sent", 1)]),
      accountWith([], [operation("sent", 1)]),
    );

    expect(pendingOperations).toEqual([]);
  });

  it("drops an expired pending operation from the account and its token account", () => {
    const expired = operation("expired", 131);
    const recent = operation("recent", 1);

    const synced = postSyncPatch(
      accountWith([recent, expired], [], [recent, expired]),
      accountWith([]),
    );

    expect(synced.pendingOperations).toEqual([recent]);
    expect(synced.subAccounts?.[0].pendingOperations).toEqual([recent]);
  });
});
