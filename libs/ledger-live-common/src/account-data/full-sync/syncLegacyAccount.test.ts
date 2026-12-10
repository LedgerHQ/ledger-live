import { Subject, concat, of, throwError } from "rxjs";
import type { Account } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import {
  setCoinObservabilityConfigReader,
  toCoinObservabilityConfig,
} from "@features/platform-coin-observability";
import {
  resetTransactionObservers,
  setTransactionObserver,
} from "@ledgerhq/transaction-observability";
import { genAccount } from "../../mock/account";
import { syncLegacyAccount } from "./syncLegacyAccount";

const getAccountBridge = jest.fn(async (..._args: unknown[]): Promise<unknown> => ({}));
jest.mock("../../bridge", () => ({
  getAccountBridge: (...args: unknown[]) => getAccountBridge(...args),
}));

const account = genAccount("full-sync", { currency: getCryptoCurrencyById("ethereum") });

const updateAccountWithUpdater = jest.fn();
const first = (a: Account) => ({ ...a, blockHeight: a.blockHeight + 1 });
const second = (a: Account) => ({ ...a, blockHeight: a.blockHeight + 2 });

const HOUR = 60 * 60 * 1000;
const missed = {
  ...account.operations[0],
  id: "missed",
  hash: "0xmissed",
  date: new Date(Date.now() - 24 * HOUR),
};
const syncedAnHourAgo = (id: string): Account => ({
  ...account,
  id,
  lastSyncDate: new Date(Date.now() - HOUR),
  operations: [],
  pendingOperations: [],
});
const stampSyncDate = (a: Account): Account => ({ ...a, lastSyncDate: new Date() });
const addMissed = (a: Account): Account => ({ ...stampSyncDate(a), operations: [missed] });
const storeHolding = (initial: Account) => {
  let stored = initial;
  return (_id: string, updater: (a: Account) => Account) => {
    stored = updater(stored);
  };
};

const options = (overrides: Partial<Parameters<typeof syncLegacyAccount>[1]> = {}) => ({
  prepareCurrency: async () => undefined,
  blacklistedTokenIds: [],
  updateAccountWithUpdater,
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

afterEach(() => {
  resetTransactionObservers();
  setCoinObservabilityConfigReader(null);
});

describe("syncLegacyAccount", () => {
  it("applies every update of the bridge sync to the store", async () => {
    const sync = jest.fn(() => of(first, second));
    getAccountBridge.mockResolvedValue({ sync });
    let stored = account;
    const store = (id: string, updater: (a: Account) => Account) => {
      expect(id).toBe(account.id);
      stored = updater(stored);
    };
    await syncLegacyAccount(
      account,
      options({ blacklistedTokenIds: ["blacklisted"], updateAccountWithUpdater: store }),
    );
    expect(stored.blockHeight).toBe(account.blockHeight + 3);
    expect(sync).toHaveBeenCalledWith(account, {
      paginationConfig: {},
      blacklistedTokenIds: ["blacklisted"],
    });
  });

  it("prepares the currency before getting the bridge", async () => {
    const calls: string[] = [];
    getAccountBridge.mockImplementation(async () => {
      calls.push("bridge");
      return { sync: () => of() };
    });
    await syncLegacyAccount(
      account,
      options({
        prepareCurrency: async () => {
          calls.push("prepare");
        },
      }),
    );
    expect(calls).toEqual(["prepare", "bridge"]);
  });

  it("shares one sync between concurrent callers of the account", async () => {
    const updates = new Subject<(a: Account) => Account>();
    const sync = jest.fn(() => updates);
    getAccountBridge.mockResolvedValue({ sync });
    const one = syncLegacyAccount(account, options());
    const other = syncLegacyAccount(account, options());
    await new Promise(resolve => setTimeout(resolve, 0));
    updates.complete();
    await Promise.all([one, other]);
    expect(sync).toHaveBeenCalledTimes(1);

    await syncLegacyAccount(account, options());
    expect(sync).toHaveBeenCalledTimes(2);
  });

  it("skips an account whose last sync completed within max age", async () => {
    const fresh = { ...account, id: "fresh" };
    const sync = jest.fn(() => of(first));
    getAccountBridge.mockResolvedValue({ sync });
    await syncLegacyAccount(fresh, options());
    await syncLegacyAccount(fresh, options(), 60_000);
    expect(sync).toHaveBeenCalledTimes(1);
    await syncLegacyAccount(fresh, options());
    expect(sync).toHaveBeenCalledTimes(2);
  });

  it("joins the sync in flight rather than answering from its first updates", async () => {
    const streaming = { ...account, id: "streaming" };
    getAccountBridge.mockResolvedValue({ sync: () => of(first) });
    await syncLegacyAccount(streaming, options());
    const updates = new Subject<(a: Account) => Account>();
    getAccountBridge.mockResolvedValue({ sync: () => updates });
    const background = syncLegacyAccount(streaming, options());
    let read = false;
    const reading = syncLegacyAccount(streaming, options(), 60_000).then(() => {
      read = true;
    });
    await new Promise(resolve => setTimeout(resolve, 0));
    updates.next(first);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(read).toBe(false);
    updates.complete();
    await Promise.all([background, reading]);
    expect(read).toBe(true);
  });

  it("does not count a failed sync as fresh", async () => {
    const failing = { ...account, id: "failing" };
    getAccountBridge.mockResolvedValue({ sync: () => throwError(() => new Error("network")) });
    await expect(syncLegacyAccount(failing, options())).rejects.toThrow("network");
    const sync = jest.fn(() => of(first));
    getAccountBridge.mockResolvedValue({ sync });
    await syncLegacyAccount(failing, options(), 60_000);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it("does not count an earlier sync as fresh once a resync failed after a partial update", async () => {
    const resynced = { ...account, id: "resynced" };
    getAccountBridge.mockResolvedValue({ sync: () => of(first) });
    await syncLegacyAccount(resynced, options());
    getAccountBridge.mockResolvedValue({
      sync: () =>
        concat(
          of(second),
          throwError(() => new Error("network")),
        ),
    });
    await expect(syncLegacyAccount(resynced, options())).rejects.toThrow("network");
    const sync = jest.fn(() => of(first));
    getAccountBridge.mockResolvedValue({ sync });
    await syncLegacyAccount(resynced, options(), 60_000);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it("syncs again when the clock moved back since the last sync", async () => {
    const moved = { ...account, id: "moved" };
    const sync = jest.fn(() => of(first));
    getAccountBridge.mockResolvedValue({ sync });
    await syncLegacyAccount(moved, options());
    jest.spyOn(Date, "now").mockReturnValueOnce(Date.now() - 1000);
    await syncLegacyAccount(moved, options(), 60_000);
    expect(sync).toHaveBeenCalledTimes(2);
  });

  it("fails, and lets the next sync run, when the store rejects an update", async () => {
    const sync = jest.fn(() => of(first));
    getAccountBridge.mockResolvedValue({ sync });
    const throwing = options({
      updateAccountWithUpdater: () => {
        throw new Error("reducer");
      },
    });
    await expect(syncLegacyAccount(account, throwing)).rejects.toThrow("reducer");
    await syncLegacyAccount(account, options());
    expect(sync).toHaveBeenCalledTimes(2);
  });

  it("reports late operations once, to the caller that started the sync", async () => {
    const started = syncedAnHourAgo("late-shared");
    const updates = new Subject<(a: Account) => Account>();
    getAccountBridge.mockResolvedValue({ sync: () => updates });
    const starterTracks = jest.fn();
    const joinerTracks = jest.fn();
    const starter = syncLegacyAccount(
      started,
      options({ updateAccountWithUpdater: storeHolding(started), onLateOperations: starterTracks }),
    );
    const joiner = syncLegacyAccount(started, options({ onLateOperations: joinerTracks }));
    await new Promise(resolve => setTimeout(resolve, 0));
    updates.next(addMissed);
    updates.complete();
    await Promise.all([starter, joiner]);

    expect(starterTracks).toHaveBeenCalledTimes(1);
    expect(starterTracks).toHaveBeenCalledWith(
      expect.objectContaining({
        currencyName: started.currency.name,
        lateOperationsCount: 1,
        baseline: "stored",
      }),
    );
    expect(joinerTracks).not.toHaveBeenCalled();
  });

  it("measures lateness from the last successful sync across a failed resync", async () => {
    const flaky = syncedAnHourAgo("late-flaky");
    const store = storeHolding(flaky);
    jest.spyOn(Date, "now").mockReturnValueOnce(Date.now() - 2 * HOUR);
    getAccountBridge.mockResolvedValue({ sync: () => of(first) });
    await syncLegacyAccount(flaky, options({ updateAccountWithUpdater: store }));
    getAccountBridge.mockResolvedValue({
      sync: () =>
        concat(
          of(stampSyncDate),
          throwError(() => new Error("network")),
        ),
    });
    await expect(
      syncLegacyAccount(flaky, options({ updateAccountWithUpdater: store })),
    ).rejects.toThrow("network");
    const onLateOperations = jest.fn();
    getAccountBridge.mockResolvedValue({ sync: () => of(addMissed) });
    await syncLegacyAccount(flaky, options({ updateAccountWithUpdater: store, onLateOperations }));

    expect(onLateOperations).toHaveBeenCalledWith(
      expect.objectContaining({ baseline: "session", lateOperationsCount: 1 }),
    );
  });

  it("reports nothing until a sync succeeds once one updated the store then failed", async () => {
    const failedFirst = syncedAnHourAgo("late-failed-first");
    const store = storeHolding(failedFirst);
    getAccountBridge.mockResolvedValue({
      sync: () =>
        concat(
          of(stampSyncDate),
          throwError(() => new Error("network")),
        ),
    });
    await expect(
      syncLegacyAccount(failedFirst, options({ updateAccountWithUpdater: store })),
    ).rejects.toThrow("network");
    const onLateOperations = jest.fn();
    getAccountBridge.mockResolvedValue({ sync: () => of(addMissed) });
    await syncLegacyAccount(
      failedFirst,
      options({ updateAccountWithUpdater: store, onLateOperations }),
    );

    expect(onLateOperations).not.toHaveBeenCalled();
  });

  it("reports nothing on the retry of a sync that failed while rebuilding a cleared cache", async () => {
    const rebuilt = syncedAnHourAgo("late-rebuilt");
    getAccountBridge.mockResolvedValue({ sync: () => of(first) });
    await syncLegacyAccount(rebuilt, options({ updateAccountWithUpdater: storeHolding(rebuilt) }));
    const clearedStore = storeHolding({ ...rebuilt, lastSyncDate: new Date(0) });
    getAccountBridge.mockResolvedValue({
      sync: () =>
        concat(
          of(stampSyncDate),
          throwError(() => new Error("network")),
        ),
    });
    await expect(
      syncLegacyAccount(rebuilt, options({ updateAccountWithUpdater: clearedStore })),
    ).rejects.toThrow("network");
    const onLateOperations = jest.fn();
    getAccountBridge.mockResolvedValue({ sync: () => of(addMissed) });
    await syncLegacyAccount(
      rebuilt,
      options({ updateAccountWithUpdater: clearedStore, onLateOperations }),
    );

    expect(onLateOperations).not.toHaveBeenCalled();
  });

  it("still reports late operations after a sync that failed before updating the store", async () => {
    const offline = syncedAnHourAgo("late-offline");
    getAccountBridge.mockResolvedValue({ sync: () => throwError(() => new Error("offline")) });
    await expect(syncLegacyAccount(offline, options())).rejects.toThrow("offline");
    const onLateOperations = jest.fn();
    getAccountBridge.mockResolvedValue({ sync: () => of(addMissed) });
    await syncLegacyAccount(
      offline,
      options({ updateAccountWithUpdater: storeHolding(offline), onLateOperations }),
    );

    expect(onLateOperations).toHaveBeenCalledTimes(1);
  });

  it("reports a pending operation the sync settled, after the store update", async () => {
    const pending = { ...account.operations[0], hash: "0xpending" };
    let held: Account = { ...account, id: "settling", pendingOperations: [pending] };
    const settle = (a: Account) => ({
      ...a,
      pendingOperations: [],
      operations: [pending, ...a.operations],
    });
    getAccountBridge.mockResolvedValue({ sync: () => of(settle) });
    const events: unknown[] = [];
    setTransactionObserver(event => events.push({ ...event, heldPending: held.pendingOperations }));
    setCoinObservabilityConfigReader(() => toCoinObservabilityConfig({ enabled: true }));

    await syncLegacyAccount(
      held,
      options({
        updateAccountWithUpdater: (_, updater) => {
          held = updater(held);
        },
      }),
    );

    expect(events).toEqual([
      expect.objectContaining({ status: "settled_success", stage: "settlement", heldPending: [] }),
    ]);
  });

  it("fails as the bridge sync fails", async () => {
    getAccountBridge.mockResolvedValue({ sync: () => throwError(() => new Error("network")) });
    await expect(syncLegacyAccount(account, options())).rejects.toThrow("network");
  });
});
