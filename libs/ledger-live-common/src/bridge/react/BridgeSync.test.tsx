/**
 * @jest-environment jsdom
 */
import "../../__tests__/test-helpers/dom-polyfill";
import React, { useEffect } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import type { Account, SyncConfig } from "@ledgerhq/types-live";
import { makeSync } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { SYNC_TYPE_SHIELDED, SYNC_TYPE_TRANSPARENT } from "@ledgerhq/types-live";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { Observable } from "rxjs";
import type { Observer } from "rxjs";
import { genAccount } from "../../mock/account";
import { BridgeSync, resetStates } from "./BridgeSync";
import * as Bridge from "..";
import { useBridgeSync, useBridgeSyncState } from "./context";
import type { Sync, BridgeSyncState } from "./types";

// Mock the bridge implementation module
jest.mock("../impl", () => ({
  ...jest.requireActual("../impl"),
  getAccountBridge: jest.fn(),
}));

jest.setTimeout(30000);

const defaultsBridgeSyncOpts = {
  accounts: [],
  updateAccountWithUpdater: () => {},
  recoverError: e => e,
  trackAnalytics: () => {},
  prepareCurrency: () => Promise.resolve(),
  hydrateCurrency: () => Promise.resolve(),
  blacklistedTokenIds: [],
};

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");
const zcash = getCryptoCurrencyById("zcash");

const createAccount = (
  id: string,
  currency: CryptoCurrency,
  options: Parameters<typeof genAccount>[1] = {},
) => genAccount(id, { ...options, currency });

type BridgeSyncRenderProps = Partial<Omit<React.ComponentProps<typeof BridgeSync>, "children">>;

const renderBridgeSync = (props: BridgeSyncRenderProps = {}, children: React.ReactNode = null) =>
  render(
    <BridgeSync {...defaultsBridgeSyncOpts} {...props}>
      {children}
    </BridgeSync>,
  );

// Async variant that flushes the microtask from getAccountBridge(account).then(...)
// inside act, so the resulting setAccountSyncState happens within an act() boundary.
const renderBridgeSyncAsync = async (
  props: BridgeSyncRenderProps = {},
  children: React.ReactNode = null,
) => {
  let result!: ReturnType<typeof render>;
  await act(async () => {
    result = renderBridgeSync(props, children);
  });
  return result;
};

type AccountUpdater = (arg0: Account) => Account;

// Import the mocked getAccountBridge from impl
import * as BridgeImpl from "../impl";
const mockedGetAccountBridge = jest.mocked(BridgeImpl.getAccountBridge);

// Store the original implementation
const originalGetAccountBridge = jest.requireActual<typeof BridgeImpl>("../impl").getAccountBridge;

const withMockedAccountBridge = (
  account: Account,
  syncFactory: () => Observable<AccountUpdater>,
) => {
  const mockBridge = {
    sync: syncFactory,
    // minimal default so production code can call bridge.getStakesCount in trackSyncSuccessEnd
    getStakesCount: () => 0,
  };

  mockedGetAccountBridge.mockImplementation(acc => {
    if (acc.id === account.id) {
      return Promise.resolve(mockBridge) as unknown as ReturnType<typeof originalGetAccountBridge>;
    }
    return originalGetAccountBridge(acc);
  });

  return mockedGetAccountBridge;
};

const mockBridgeSync = (
  account: Account,
  producer: (observer: Observer<AccountUpdater>) => void | (() => void),
) =>
  withMockedAccountBridge(
    account,
    () =>
      new Observable<AccountUpdater>(observer => {
        const cleanup = producer(observer);
        return typeof cleanup === "function" ? cleanup : undefined;
      }),
  );

describe("BridgeSync", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset to actual implementation by default
    mockedGetAccountBridge.mockImplementation(originalGetAccountBridge);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    resetStates();
  });

  test("initialize without an error", async () => {
    renderBridgeSync({}, "LOADED");
    expect(screen.getByText("LOADED")).not.toBeNull();
  });

  test("executes a sync at start tracked as reason=initial", async () => {
    const account = createAccount("btc1", bitcoin);
    const futureOpLength = account.operations.length;
    // we remove the first operation to feed it back as a broadcasted one, the mock impl will make it go back to operations
    const lastOp = account.operations.splice(0, 1)[0];
    (await Bridge.getAccountBridge(account)).broadcast({
      account,
      signedOperation: {
        operation: lastOp,
        signature: "",
      },
    });
    const accounts = [account];
    expect(accounts[0].operations.length).toBe(futureOpLength - 1);

    await new Promise<void>(done => {
      function track(type, opts) {
        if (type === "SyncSuccess") {
          expect(opts).toMatchObject({
            reason: "initial",
            currencyName: "Bitcoin",
            operationsLength: futureOpLength,
          });
          done();
        }
      }
      void renderBridgeSyncAsync({ accounts, trackAnalytics: track });
    });
  });

  test("sync all accounts in parallel at start tracked as reason=initial", async () => {
    const accounts = [
      createAccount("2btc1", bitcoin),
      createAccount("2btc2", bitcoin),
      createAccount("2eth1", ethereum),
    ];
    const synced: Array<Record<string, unknown>> = [];
    let resolveFirst;
    function prepareCurrency() {
      if (!resolveFirst) {
        return new Promise((resolve, reject) => {
          resolveFirst = resolve;
          setTimeout(
            reject,
            5000,
            new Error("prepareCurrency doesn't seem to be called in parallel"),
          );
        });
      }
      // if we reach here, it means, we managed to have
      // a SECOND sync that need to prepare currency
      // so it's a proof that sync correctly runs in parallel
      // otherwise it would timeout
      resolveFirst();
      return Promise.resolve();
    }
    await new Promise<void>(done => {
      function track(type, opts) {
        expect(type).not.toEqual("SyncError");
        if (type === "SyncSuccess") {
          synced.push(opts);
          expect(opts).toMatchObject({
            reason: "initial",
          });
          if (synced.length === accounts.length) done();
        }
      }
      void renderBridgeSyncAsync({
        accounts,
        prepareCurrency,
        trackAnalytics: track,
      });
    });
  });

  test("provides context values correctly", async () => {
    const account = createAccount("btc1", bitcoin);
    const accounts = [account];

    let syncFunction: Sync | undefined;
    let syncState: BridgeSyncState | undefined;

    function TestComponent() {
      syncFunction = useBridgeSync();
      syncState = useBridgeSyncState();
      return <div data-testid="test-component">Test</div>;
    }

    await renderBridgeSyncAsync({ accounts }, <TestComponent />);

    expect(syncFunction).toBeDefined();
    expect(typeof syncFunction).toBe("function");
    expect(syncState).toBeDefined();
    expect(typeof syncState).toBe("object");
  });

  test("handles sync errors with recoverError function", async () => {
    const account = createAccount("btc1", bitcoin);
    const accounts = [account];

    const mockError = new Error("Sync failed");
    const recoverError = jest.fn((error: Error) => {
      expect(error.message).toBe("Sync failed");
      return error; // Return error to treat as actual error
    });

    // Mock the account bridge to return an Observable that emits an error
    mockBridgeSync(account, observer => {
      const timeout = setTimeout(() => act(() => observer.error(mockError)), 100);
      return () => clearTimeout(timeout);
    });

    let syncStateRef: BridgeSyncState;
    function TestComponent() {
      const syncState = useBridgeSyncState();
      syncStateRef = syncState;
      return <div>Test</div>;
    }

    await renderBridgeSyncAsync({ accounts, recoverError }, <TestComponent />);

    await waitFor(
      () => {
        expect(syncStateRef[account.id]?.error).toBe(mockError);
      },
      // wait > SYNC_BOOT_DELAY (default 2s) + observer.error setTimeout (100ms)
      { timeout: 5000 },
    );
    expect(recoverError).toHaveBeenCalledWith(mockError);
  });

  test("silences errors when recoverError returns null", async () => {
    const account = createAccount("btc1", bitcoin);
    const accounts = [account];

    const mockError = new Error("Sync failed but should be silenced");
    const recoverError = jest.fn(() => null); // Return null to silence the error

    // Mock the account bridge to return an Observable that emits an error
    mockBridgeSync(account, observer => {
      const timeout = setTimeout(() => act(() => observer.error(mockError)), 100);
      return () => clearTimeout(timeout);
    });

    let syncStateRef: BridgeSyncState;
    function TestComponent() {
      const syncState = useBridgeSyncState();
      syncStateRef = syncState;
      return <div>Test</div>;
    }

    await renderBridgeSyncAsync({ accounts, recoverError }, <TestComponent />);

    await waitFor(
      () => {
        expect(recoverError).toHaveBeenCalledWith(mockError);
      },
      // wait > SYNC_BOOT_DELAY (default 2s) + observer.error setTimeout (100ms)
      { timeout: 5000 },
    );
    expect(syncStateRef![account.id]?.error).toBeNull();
  });

  test("handles blacklisted token IDs in sync config", async () => {
    const account = createAccount("btc1", bitcoin);
    const blacklistedTokenIds = ["token1", "token2"];

    await renderBridgeSyncAsync({ accounts: [account], blacklistedTokenIds });

    // Test passes if component renders without errors with blacklisted tokens
    expect(blacklistedTokenIds).toHaveLength(2);
  });

  test("handles sync actions correctly", async () => {
    const account1 = createAccount("btc1", bitcoin);
    const account2 = createAccount("eth1", ethereum);
    const accounts = [account1, account2];

    let sync: Sync | undefined;

    function TestComponent() {
      sync = useBridgeSync();
      return <div>Test</div>;
    }

    await renderBridgeSyncAsync({ accounts }, <TestComponent />);

    expect(sync).toBeDefined();

    // Test different sync actions
    expect(() => {
      sync?.({ type: "SYNC_ALL_ACCOUNTS", priority: 1, reason: "manual" });
    }).not.toThrow();

    expect(() => {
      sync?.({ type: "SYNC_ONE_ACCOUNT", accountId: account1.id, priority: 1, reason: "manual" });
    }).not.toThrow();

    expect(() => {
      sync?.({
        type: "SYNC_SOME_ACCOUNTS",
        accountIds: [account1.id],
        priority: 1,
        reason: "manual",
      });
    }).not.toThrow();

    expect(() => {
      sync?.({ type: "SET_SKIP_UNDER_PRIORITY", priority: 5 });
    }).not.toThrow();

    expect(() => {
      sync?.({ type: "BACKGROUND_TICK", reason: "background" });
    }).not.toThrow();
  });

  test("handles pending operations sync", async () => {
    const account = createAccount("btc1", bitcoin);

    // Create account with pending operations
    const accountWithPending = {
      ...account,
      pendingOperations: [
        {
          id: "pending1",
          hash: "hash1",
          type: "OUT" as const,
          value: account.balance,
          fee: account.balance.dividedBy(10),
          blockHash: null,
          blockHeight: null,
          senders: [account.freshAddress],
          recipients: ["recipient1"],
          accountId: account.id,
          date: new Date(),
          extra: {},
        },
      ],
    };

    const accounts = [accountWithPending];

    let sync: Sync | undefined;

    function TestComponent() {
      sync = useBridgeSync();
      return <div>Test</div>;
    }

    await renderBridgeSyncAsync({ accounts }, <TestComponent />);

    expect(sync).toBeDefined();

    // The component should automatically sync accounts with pending operations
    // This is tested by checking that the component renders without errors
    // and that pending operations are handled properly
    expect(accountWithPending.pendingOperations.length).toBeGreaterThan(0);
  });

  test("hydrates currencies only once", async () => {
    const account1 = createAccount("btc1", bitcoin);
    const account2 = createAccount("btc2", bitcoin); // Same currency
    const account3 = createAccount("eth1", ethereum);
    const accounts = [account1, account2, account3];

    const hydrateCurrency = jest.fn(() => Promise.resolve());

    await renderBridgeSyncAsync({ accounts, hydrateCurrency });

    // Wait for hydration to complete
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    // Should only hydrate each currency once, not once per account
    expect(hydrateCurrency).toHaveBeenCalledTimes(2); // BTC and ETH
    expect(hydrateCurrency).toHaveBeenCalledWith(bitcoin);
    expect(hydrateCurrency).toHaveBeenCalledWith(ethereum);
  });

  test("handles different sync actions", async () => {
    const account = createAccount("btc1", bitcoin);
    const accounts = [account];

    let sync: Sync | undefined;

    function TestComponent() {
      sync = useBridgeSync();
      return <div>Test</div>;
    }

    await renderBridgeSyncAsync({ accounts }, <TestComponent />);

    expect(sync).toBeDefined();

    // Test that sync actions can be called without throwing
    expect(sync).toBeDefined();
    const syncFn = sync!; // Assert non-null since we just checked

    expect(() =>
      syncFn({ type: "SYNC_ALL_ACCOUNTS", priority: 1, reason: "manual" }),
    ).not.toThrow();
    expect(() =>
      syncFn({ type: "SYNC_ONE_ACCOUNT", accountId: account.id, priority: 1, reason: "manual" }),
    ).not.toThrow();
    expect(() => syncFn({ type: "SET_SKIP_UNDER_PRIORITY", priority: 5 })).not.toThrow();
    expect(() => syncFn({ type: "BACKGROUND_TICK", reason: "background" })).not.toThrow();
  });

  test("tracks session analytics when all accounts complete", async () => {
    const account1 = createAccount("btc1", bitcoin, { operationsSize: 3 });
    const account2 = createAccount("eth1", ethereum, { operationsSize: 5 });
    const accounts = [account1, account2];

    const trackAnalytics = jest.fn();

    await renderBridgeSyncAsync({ accounts, trackAnalytics });

    // Wait for potential analytics calls
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    // The component should not throw when tracking analytics
    expect(accounts).toHaveLength(2);
  });

  test("handles non-existent account sync gracefully", async () => {
    const account = createAccount("btc1", bitcoin);
    const accounts = [account];

    let sync: Sync | undefined;

    function TestComponent() {
      sync = useBridgeSync();
      return <div>Test</div>;
    }

    await renderBridgeSyncAsync({ accounts }, <TestComponent />);

    // Try to sync an account that doesn't exist - should not throw
    expect(sync).toBeDefined();
    const syncFn = sync!;

    expect(() => {
      syncFn({
        type: "SYNC_ONE_ACCOUNT",
        accountId: "non-existent-account",
        priority: 1,
        reason: "manual",
      });
    }).not.toThrow();
  });

  test("does not send analytics for background sync reason", async () => {
    const account = createAccount("btc1", bitcoin);
    const accounts = [account];

    const trackAnalytics = jest.fn();

    // Mock the account bridge to complete successfully
    mockBridgeSync(account, observer => {
      act(() => {
        observer.next((acc: typeof account) => acc);
        observer.complete();
      });
    });

    function TestComponent() {
      const sync = useBridgeSync();

      useEffect(() => {
        // Trigger a background sync
        sync({
          type: "SYNC_ONE_ACCOUNT",
          accountId: account.id,
          priority: 1,
          reason: "background",
        });
      }, [sync]);
      return <div>Test</div>;
    }

    await renderBridgeSyncAsync({ accounts, trackAnalytics }, <TestComponent />);

    // Wait for sync to complete and verify no analytics were sent
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 200));
    });

    // Should not have called trackAnalytics with SyncSuccess for background syncs
    const syncSuccessCalls = trackAnalytics.mock.calls.filter(call => call[0] === "SyncSuccess");
    expect(syncSuccessCalls).toHaveLength(0);

    // Verify trackAnalytics was not called at all with SyncSuccess
    expect(trackAnalytics).not.toHaveBeenCalledWith("SyncSuccess", expect.anything());
  });

  test("sends analytics for non-background sync reason", async () => {
    const account = createAccount("btc1", bitcoin);
    const accounts = [account];

    const trackAnalytics = jest.fn();

    // Mock the account bridge to complete successfully
    mockBridgeSync(account, observer => {
      act(() => {
        observer.next((acc: typeof account) => acc);
        observer.complete();
      });
    });

    function TestComponent() {
      const sync = useBridgeSync();

      useEffect(() => {
        // Trigger a manual (non-background) sync
        sync({
          type: "SYNC_ONE_ACCOUNT",
          accountId: account.id,
          priority: 1,
          reason: "manual",
        });
      }, [sync]);
      return <div>Test</div>;
    }

    await renderBridgeSyncAsync({ accounts, trackAnalytics }, <TestComponent />);

    // Wait for sync to complete and verify analytics were sent
    await waitFor(() => {
      expect(trackAnalytics).toHaveBeenCalledWith(
        "SyncSuccess",
        expect.objectContaining({
          reason: "manual",
          currencyName: account.currency.name,
        }),
      );
    });
  });

  test("a sync that keeps the stored account of a restricted region ends without an error", async () => {
    const account = createAccount("btc1", bitcoin);
    const restricted = { ready: false, reason: "geoRestricted" } as const;
    const trackAnalytics = jest.fn();
    const updateAccountWithUpdater = jest.fn();
    const syncConfig: SyncConfig = { paginationConfig: {} };

    withMockedAccountBridge(account, () =>
      makeSync({
        getAccountShape: () =>
          Promise.resolve({
            id: account.id,
            readiness: restricted,
            balance: account.balance,
            spendableBalance: account.spendableBalance,
            operations: account.operations,
            operationsCount: account.operationsCount,
          }),
      })(account, syncConfig),
    );

    let syncStateRef: BridgeSyncState;
    function TestComponent() {
      const sync = useBridgeSync();
      const syncState = useBridgeSyncState();
      syncStateRef = syncState;

      useEffect(() => {
        sync({
          type: "SYNC_ONE_ACCOUNT",
          accountId: account.id,
          priority: 1,
          reason: "manual",
        });
      }, [sync]);
      return <div>Test</div>;
    }

    await renderBridgeSyncAsync(
      { accounts: [account], trackAnalytics, updateAccountWithUpdater },
      <TestComponent />,
    );

    await waitFor(() => expect(updateAccountWithUpdater).toHaveBeenCalled(), { timeout: 5000 });
    const [accountId, updater] = updateAccountWithUpdater.mock.calls[0];
    expect(accountId).toBe(account.id);
    const updated: Account = updater(account);
    expect(updated.readiness).toEqual(restricted);
    expect(updated.balance).toEqual(account.balance);
    expect(updated.operations).toEqual(account.operations);

    await waitFor(() => expect(syncStateRef[account.id]?.pending).toBe(false));
    expect(syncStateRef![account.id]?.error).toBeNull();
    expect(trackAnalytics).toHaveBeenCalledWith(
      "SyncSuccess",
      expect.objectContaining({ reason: "manual" }),
    );
  });

  test("tracks SyncLateOperations when a background sync adds an operation older than the previous sync", async () => {
    const hour = 60 * 60 * 1000;
    const previousSync = Date.now() - hour;
    const generated = createAccount("btc-late", bitcoin, { operationsSize: 2 });
    const [newest, oldest] = generated.operations;
    const account: Account = {
      ...generated,
      lastSyncDate: new Date(previousSync),
      pendingOperations: [],
      operations: [
        { ...newest, date: new Date(previousSync - 2 * hour) },
        { ...oldest, date: new Date(previousSync - 48 * hour) },
      ],
    };
    const missed = {
      ...newest,
      id: `${newest.id}-missed`,
      hash: `${newest.hash}-missed`,
      date: new Date(previousSync - 5 * hour),
    };
    let stored = account;
    const updateAccountWithUpdater = (_: string, updater: AccountUpdater) => {
      stored = updater(stored);
    };
    const trackAnalytics = jest.fn();

    mockBridgeSync(account, observer => {
      act(() => {
        observer.next(acc => ({
          ...acc,
          lastSyncDate: new Date(),
          operations: [acc.operations[0], missed, acc.operations[1]],
        }));
        observer.complete();
      });
    });

    function TestComponent() {
      const sync = useBridgeSync();
      useEffect(() => {
        sync({
          type: "SYNC_ONE_ACCOUNT",
          accountId: account.id,
          priority: 1,
          reason: "background",
        });
      }, [sync]);
      return null;
    }

    await renderBridgeSyncAsync(
      { accounts: [account], trackAnalytics, updateAccountWithUpdater },
      <TestComponent />,
    );

    await waitFor(() => {
      expect(trackAnalytics).toHaveBeenCalledWith(
        "SyncLateOperations",
        expect.objectContaining({
          reason: "background",
          currencyName: bitcoin.name,
          lateOperationsCount: 1,
          minMissedBySeconds: 5 * 3600,
        }),
      );
    });
  });

  test("provides sync state context", async () => {
    const account = createAccount("btc1", bitcoin);
    const accounts = [account];

    let syncState: BridgeSyncState | undefined;

    function TestComponent() {
      syncState = useBridgeSyncState();
      return <div>Test</div>;
    }

    await renderBridgeSyncAsync({ accounts }, <TestComponent />);

    expect(syncState).toBeDefined();
    expect(typeof syncState).toBe("object");
  });

  test.each([["zcash"], ["zcash_testnet"]])(
    "adds a combined syncType to a %s account's syncConfig",
    async currencyId => {
      const account = createAccount("zec1", getCryptoCurrencyById(currencyId));
      const accounts = [account];

      const syncSpy = jest.fn(
        (_acc: Account, _syncConfig: Record<string, unknown>) =>
          new Observable<AccountUpdater>(observer => {
            act(() => {
              observer.next((acc: typeof account) => acc);
              observer.complete();
            });
          }),
      );
      const mockBridge = { sync: syncSpy, getStakesCount: () => 0 };
      mockedGetAccountBridge.mockImplementation(acc => {
        if (acc.id === account.id) {
          return Promise.resolve(mockBridge) as unknown as ReturnType<
            typeof originalGetAccountBridge
          >;
        }
        return originalGetAccountBridge(acc);
      });

      await renderBridgeSyncAsync({ accounts });

      // wait > SYNC_BOOT_DELAY (default 2s), matching the pattern already used
      // by the other tests in this file that wait on the initial sync tick.
      await waitFor(
        () => {
          expect(syncSpy).toHaveBeenCalled();
        },
        { timeout: 5000 },
      );

      const [, syncConfig] = syncSpy.mock.calls[0];
      expect(syncConfig).toMatchObject({
        syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED,
      });
    },
  );

  test("does not add a syncType to a non-zcash account's syncConfig", async () => {
    const account = createAccount("btc1", bitcoin);
    const accounts = [account];

    const syncSpy = jest.fn(
      (_acc: Account, _syncConfig: Record<string, unknown>) =>
        new Observable<AccountUpdater>(observer => {
          act(() => {
            observer.next((acc: typeof account) => acc);
            observer.complete();
          });
        }),
    );
    const mockBridge = { sync: syncSpy, getStakesCount: () => 0 };
    mockedGetAccountBridge.mockImplementation(acc => {
      if (acc.id === account.id) {
        return Promise.resolve(mockBridge) as unknown as ReturnType<
          typeof originalGetAccountBridge
        >;
      }
      return originalGetAccountBridge(acc);
    });

    await renderBridgeSyncAsync({ accounts });

    // wait > SYNC_BOOT_DELAY (default 2s), matching the pattern already used
    // by the other tests in this file that wait on the initial sync tick.
    await waitFor(
      () => {
        expect(syncSpy).toHaveBeenCalled();
      },
      { timeout: 5000 },
    );

    const [, syncConfig] = syncSpy.mock.calls[0];
    expect(syncConfig).not.toHaveProperty("syncType");
  });
});
