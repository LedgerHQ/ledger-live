import { getCryptoCurrencyById, listCryptoCurrencies } from "@domain/entity-currency-crypto";
import type {
  Account,
  Operation,
  SyncConfig,
  TokenAccount,
  TransactionCommon,
} from "@ledgerhq/types-live";
import type { CryptoCurrency } from "../types";
import BigNumber from "bignumber.js";
import {
  firstValueFrom,
  lastValueFrom,
  Observable,
  of,
  Subscription,
  throwError,
  toArray,
} from "rxjs";
import {
  AccountShapeInfo,
  bip32asBuffer,
  makeAccountBridgeReceive,
  makeScanAccounts,
  makeSync,
  mergeOps,
  mergeOpsKeepingOlder,
  updateTransaction,
} from "./jsHelpers";
import { createEmptyHistoryCache } from "../account/balanceHistoryCache";
import { WrongDeviceForAccount } from "../errors";
import { getEnv, setEnv } from "@ledgerhq/live-env";

describe("updateTransaction", () => {
  it("should not update the transaction object", () => {
    const transaction: TransactionCommon = {
      recipient: "0x17733CAb76d9A2112576443F21735789733B1ca3",
      amount: new BigNumber("10000000000000"),
    };

    const updatedTransaction = updateTransaction(transaction, {
      recipient: "0x17733CAb76d9A2112576443F21735789733B1ca3",
      amount: new BigNumber("10000000000000"),
    });

    expect(transaction).toBe(updatedTransaction);
  });

  it("should update the transaction object", () => {
    const transaction: TransactionCommon = {
      recipient: "0x17733CAb76d9A2112576443F21735789733B1ca3",
      amount: new BigNumber("10000000000000"),
    };

    const updatedTransaction = updateTransaction(transaction, {
      recipient: "0x17733CAb76d9A2112576443F21735789733B1ca3",
      amount: new BigNumber("20000000000000"),
    });

    expect(transaction).not.toBe(updatedTransaction);

    expect(updatedTransaction).toEqual({
      ...transaction,
      amount: new BigNumber("20000000000000"),
    });
  });
});

describe("makeSync", () => {
  it("returns a function to update account that give a new instance of account", async () => {
    // Given
    const account = createAccount({
      id: "12",
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });

    // When
    const accountUpdater = makeSync({
      getAccountShape: (_accountShape: AccountShapeInfo) => Promise.resolve({} as Account),
      postSync: (_initial: Account, acc: Account) => ({
        ...acc,
        lastSyncDate: new Date("2024-05-12T17:04:42"),
      }),
    })(account, {} as SyncConfig);
    const updater = await firstValueFrom(accountUpdater);
    const newAccount = updater(account);

    // Then
    const nonUpdatedFields = {
      ...account,
      id: expect.any(String),
      creationDate: expect.any(Date),
      lastSyncDate: expect.any(Date),
      subAccounts: [],
      balances: [{ value: account.balance }],
    };
    expect(newAccount).toEqual(nonUpdatedFields);
    expect(newAccount.id).not.toEqual(account.id);
    expect(newAccount.creationDate).not.toEqual(account.creationDate);
    expect(newAccount.lastSyncDate).not.toEqual(account.lastSyncDate);
  });

  it.each([
    [
      "clears a stored historyRecheck when the shape sets it to undefined",
      { historyRecheck: undefined },
      undefined,
    ],
    ["keeps a stored historyRecheck when the shape omits the key", {}, { reason: "failed" }],
  ])("%s", async (_name, shape, expected) => {
    const account = createAccount({ id: "12" });
    account.historyRecheck = { reason: "failed" };

    const updater = await firstValueFrom(
      makeSync({
        getAccountShape: (_accountShape: AccountShapeInfo) => Promise.resolve(shape as Account),
      })(account, {} as SyncConfig),
    );

    expect(updater(account).historyRecheck).toEqual(expected);
  });

  it("returns a account with a corrected formatted id", async () => {
    // Given
    const account = createAccount({
      id: "12",
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });

    // When
    const accountUpdater = makeSync({
      getAccountShape: (_accountShape: AccountShapeInfo) => Promise.resolve({} as Account),
    })(account, {} as SyncConfig);
    const updater = await firstValueFrom(accountUpdater);
    const newAccount = updater(account);

    // Then
    const expectedAccount = {
      ...account,
      id: "js:2:bitcoin::",
      subAccounts: undefined,
    };
    expect(newAccount.id).toEqual(expectedAccount.id);
  });

  it("does not add customData when not present", async () => {
    // Given
    const account = createAccount({
      id: `js:2:bitcoin::`,
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });

    // When
    const accountUpdater = makeSync({
      getAccountShape: (_accountShape: AccountShapeInfo) => Promise.resolve({} as Account),
    })(account, {} as SyncConfig);
    const updater = await firstValueFrom(accountUpdater);
    const newAccount = updater(account);

    // Then
    expect(newAccount.id).toEqual("js:2:bitcoin::");
    expect(newAccount.id).not.toContain("specific-chain-data");
  });

  it("preserves customData in account.id when present", async () => {
    // Given
    const customData = "specific-chain-data";
    const account = createAccount({
      id: `js:2:bitcoin:::${customData}`,
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });

    // When
    const accountUpdater = makeSync({
      getAccountShape: (_accountShape: AccountShapeInfo) => Promise.resolve({} as Account),
    })(account, {} as SyncConfig);
    const updater = await firstValueFrom(accountUpdater);
    const newAccount = updater(account);

    // Then
    expect(newAccount.id).toEqual(account.id);
  });

  it("does not re-key or clear the account when xpub holds the public key instead of the address", async () => {
    // Account id is address-based; xpub now carries the account public key (post device-heal).
    // Identity must come from the immutable id, not the mutable xpub field, so the id is unchanged
    // and the account is NOT cleared/rebuilt on resync.
    const account = createAccount({
      id: "js:2:bitcoin:tz1address:",
      freshAddress: "tz1address",
      xpub: "edpkPublicKeyDifferentFromTheAddress",
    });

    // When
    let capturedInitialAccount: unknown;
    const accountUpdater = makeSync({
      getAccountShape: (info: AccountShapeInfo) => {
        capturedInitialAccount = info.initialAccount;
        return Promise.resolve({} as Account);
      },
    })(account, {} as SyncConfig);
    const updater = await firstValueFrom(accountUpdater);
    const newAccount = updater(account);

    // Then — id stays address-based (would be re-keyed to the pubkey if derived from initial.xpub) ...
    expect(newAccount.id).toEqual("js:2:bitcoin:tz1address:");
    // ... and needClear was false: getAccountShape received the original account, not a cleared copy.
    expect(capturedInitialAccount).toBe(account);
  });

  it("still recomputes the id on a legitimate change (derivationMode)", async () => {
    // Stored id has derivationMode="", but the account's derivationMode is "segwit":
    // a legitimate mismatch must still recompute the id (needClear preserved).
    const account = createAccount({
      id: "js:2:bitcoin:tz1address:",
      freshAddress: "tz1address",
      derivationMode: "segwit",
    });

    // When
    const accountUpdater = makeSync({
      getAccountShape: (_accountShape: AccountShapeInfo) => Promise.resolve({} as Account),
    })(account, {} as SyncConfig);
    const updater = await firstValueFrom(accountUpdater);
    const newAccount = updater(account);

    // Then
    expect(newAccount.id).toEqual("js:2:bitcoin:tz1address:segwit");
  });

  it("supports getAccountShape returning an Observable", async () => {
    const account = createAccount({
      id: "12",
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });
    const accountUpdater = makeSync({
      getAccountShape: () => of({} as Partial<Account>),
    })(account, {} as SyncConfig);
    const updater = await firstValueFrom(accountUpdater);
    const newAccount = updater(account);
    expect(newAccount).toBeDefined();
    expect(newAccount.id).not.toEqual(account.id);
  });

  it("emits multiple updater events when getAccountShape Observable emits multiple shapes", async () => {
    const account = createAccount({
      id: "multi",
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });
    const sync$ = makeSync({
      getAccountShape: () =>
        of({} as Partial<Account>, {} as Partial<Account>, {} as Partial<Account>),
    })(account, {} as SyncConfig);
    const updaters: Array<(a: Account) => Account> = [];
    await new Promise<void>((resolve, reject) => {
      let sub: ReturnType<typeof sync$.subscribe> | null = null;
      sub = sync$.subscribe({
        next: updater => updaters.push(updater),
        error: err => {
          sub?.unsubscribe();
          reject(err);
        },
        complete: () => resolve(),
      });
    });
    expect(updaters).toHaveLength(3);
  });

  it("tears down inner subscription when sync Observable is unsubscribed", async () => {
    const account = createAccount({
      id: "12",
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });
    let resolveShape: (value: Partial<Account>) => void;
    const shapePromise = new Promise<Partial<Account>>(resolve => {
      resolveShape = resolve;
    });
    const nextSpy = jest.fn();
    const completeSpy = jest.fn();
    const sync$ = makeSync({
      getAccountShape: () => shapePromise,
    })(account, {} as SyncConfig);
    const sub = sync$.subscribe({
      next: nextSpy,
      complete: completeSpy,
    });
    sub.unsubscribe();
    resolveShape!({} as Account);
    await new Promise(r => setImmediate(r));
    expect(nextSpy).not.toHaveBeenCalled();
    expect(completeSpy).not.toHaveBeenCalled();
  });

  it("does not forward observer error when unsubscribed before shape errors", async () => {
    const account = createAccount({
      id: "12",
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });
    let rejectShape: (reason: unknown) => void;
    const shapePromise = new Promise<Partial<Account>>((_, reject) => {
      rejectShape = reject;
    });
    const errorSpy = jest.fn();
    const sync$ = makeSync({
      getAccountShape: () => shapePromise,
    })(account, {} as SyncConfig);
    const sub = sync$.subscribe({ error: errorSpy });
    sub.unsubscribe();
    rejectShape!(new Error("shape error"));
    await new Promise(r => setImmediate(r));
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("does not forward getAccountShape rejection when already unsubscribed", async () => {
    const account = createAccount({
      id: "12",
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });
    let rejectGetAccountShape: (reason: unknown) => void;
    const getAccountShapePromise = new Promise<Partial<Account>>((_, reject) => {
      rejectGetAccountShape = reject;
    });
    const errorSpy = jest.fn();
    const sync$ = makeSync({
      getAccountShape: () => getAccountShapePromise,
    })(account, {} as SyncConfig);
    const sub = sync$.subscribe({ error: errorSpy });
    sub.unsubscribe();
    rejectGetAccountShape!(new Error("getAccountShape failed"));
    await new Promise(r => setImmediate(r));
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("unsubscribes inner subscription when cancelled during shape subscribe", async () => {
    const account = createAccount({
      id: "12",
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });
    const nextSpy = jest.fn();
    const completeSpy = jest.fn();
    const errorSpy = jest.fn();
    // oxlint-disable-next-line eslint/prefer-const -- assigned after Observable setup
    let sub: Subscription;
    const sync$ = makeSync({
      getAccountShape: () =>
        new Observable<Partial<Account>>(() => {
          setImmediate(() => sub?.unsubscribe());
        }),
    })(account, {} as SyncConfig);
    sub = sync$.subscribe({
      next: nextSpy,
      complete: completeSpy,
      error: errorSpy,
    });
    await new Promise(r => setImmediate(r));
    expect(nextSpy).not.toHaveBeenCalled();
    expect(completeSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("errors when getAccountShape rejects", async () => {
    const account = createAccount({
      id: "12",
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });
    const sync$ = makeSync({
      getAccountShape: () => Promise.reject(new Error("getAccountShape failed")),
    })(account, {} as SyncConfig);
    await expect(firstValueFrom(sync$)).rejects.toThrow("getAccountShape failed");
  });

  it("errors when getAccountShape returns an Observable that errors", async () => {
    const account = createAccount({
      id: "12",
      creationDate: new Date("2024-05-12T17:04:12"),
      lastSyncDate: new Date("2024-05-12T17:04:12"),
    });
    const sync$ = makeSync({
      getAccountShape: (_accountShape, _config) =>
        throwError(() => new Error("Observable shape error")),
    })(account, {} as SyncConfig);
    await expect(firstValueFrom(sync$)).rejects.toThrow("Observable shape error");
  });

  describe("balances", () => {
    const syncWith = async (
      account: Account,
      shape: Partial<Account>,
      options: Partial<Parameters<typeof makeSync>[0]> = {},
    ) => {
      const sync$ = makeSync({
        getAccountShape: () => Promise.resolve(shape),
        ...options,
      })(account, {} as SyncConfig);
      const updater = await firstValueFrom(sync$);
      return updater(account);
    };

    it("sets the default row when the family gives none", async () => {
      const account = createAccount({ id: "js:2:bitcoin::" });
      const synced = await syncWith(account, {
        balance: new BigNumber(100),
        spendableBalance: new BigNumber(80),
      });

      expect(synced.balances).toEqual([{ value: new BigNumber(100), locked: new BigNumber(20) }]);
    });

    it("never keeps the rows of a previous sync", async () => {
      const account = createAccount({
        id: "js:2:bitcoin::",
        balance: new BigNumber(10),
        spendableBalance: new BigNumber(10),
        balances: [{ value: new BigNumber(10), pool: "stale" }],
      });
      const synced = await syncWith(account, {
        balance: new BigNumber(250),
        spendableBalance: new BigNumber(250),
      });

      expect(synced.balances).toEqual([{ value: new BigNumber(250) }]);
    });

    it("applies the rows the family produces when they partition the balance", async () => {
      const account = createAccount({ id: "js:2:bitcoin::" });
      const rows = [
        { value: new BigNumber(60), pool: "a" },
        { value: new BigNumber(40), pool: "b", private: true },
      ];
      const synced = await syncWith(
        account,
        { balance: new BigNumber(100), spendableBalance: new BigNumber(100) },
        { getAccountBalances: () => ({ account: rows }) },
      );

      expect(synced.balances).toEqual(rows);
    });

    it("falls back to the default row when the produced rows do not add up", async () => {
      const account = createAccount({ id: "js:2:bitcoin::" });
      const synced = await syncWith(
        account,
        { balance: new BigNumber(100), spendableBalance: new BigNumber(100) },
        { getAccountBalances: () => ({ account: [{ value: new BigNumber(1), pool: "a" }] }) },
      );

      expect(synced.balances).toEqual([{ value: new BigNumber(100) }]);
    });

    it("gives the account after postSync to getAccountBalances", async () => {
      const pending = {
        id: "p1",
        hash: "p1",
        date: new Date(),
        senders: [],
      } as unknown as Operation;
      const account = createAccount({ id: "js:2:bitcoin::", pendingOperations: [pending] });
      const getAccountBalances = jest.fn(() => ({}));
      await syncWith(
        account,
        { balance: new BigNumber(5), spendableBalance: new BigNumber(5) },
        {
          postSync: (_initial: Account, synced: Account) => ({ ...synced, pendingOperations: [] }),
          getAccountBalances,
        },
      );

      expect(getAccountBalances).toHaveBeenCalledTimes(1);
      const [seen] = getAccountBalances.mock.calls[0] as unknown as [Account];
      expect(seen.pendingOperations).toEqual([]);
    });
  });

  describe("a shape that carries the stored account data", () => {
    const op = (id: string) =>
      ({
        id,
        hash: id,
        type: "IN",
        date: new Date("2024-05-12T17:04:12"),
        value: new BigNumber(1),
      }) as Operation;
    const restricted = { ready: false, reason: "geoRestricted" } as const;
    const tokenAccount = {
      type: "TokenAccount",
      id: "token-1",
      parentId: "js:2:bitcoin::",
      balance: new BigNumber(7),
      spendableBalance: new BigNumber(7),
      operationsCount: 0,
      operations: [],
      pendingOperations: [],
      creationDate: new Date(),
      balanceHistoryCache: createEmptyHistoryCache(),
      swapHistory: [],
    } as unknown as NonNullable<Account["subAccounts"]>[number];

    const stored = () =>
      createAccount({
        id: "js:2:bitcoin::",
        balance: new BigNumber(100),
        spendableBalance: new BigNumber(80),
        operations: [op("stored")],
        operationsCount: 1,
        subAccounts: [tokenAccount],
        lastSyncDate: new Date(1_700_000_000_000),
      });

    it.each([true, false])(
      "keeps balances, operations and token accounts and adds the mark when shouldMergeOps is %s",
      async mergesOps => {
        const account = stored();
        const sync$ = makeSync({
          getAccountShape: () =>
            Promise.resolve({
              id: account.id,
              readiness: restricted,
              balance: account.balance,
              spendableBalance: account.spendableBalance,
              operations: account.operations,
              operationsCount: account.operationsCount,
            }),
          shouldMergeOps: mergesOps,
        })(account, {} as SyncConfig);

        const synced = (await firstValueFrom(sync$))(account);

        expect(synced.readiness).toEqual(restricted);
        expect(synced.balance).toEqual(new BigNumber(100));
        expect(synced.spendableBalance).toEqual(new BigNumber(80));
        expect(synced.operations.map(o => o.id)).toEqual(["stored"]);
        expect(synced.subAccounts?.map(sub => [sub.id, sub.balance])).toEqual([
          ["token-1", new BigNumber(7)],
        ]);
        expect(synced.lastSyncDate.getTime()).toBeGreaterThan(1_700_000_000_000);
      },
    );

    it("keeps the stored readiness when the shape carries none", async () => {
      const account = { ...stored(), readiness: restricted };
      const sync$ = makeSync({
        getAccountShape: () => Promise.resolve({ id: account.id, balance: new BigNumber(101) }),
      })(account, {} as SyncConfig);

      const synced = (await firstValueFrom(sync$))(account);

      expect(synced.readiness).toEqual(restricted);
      expect(synced.balance).toEqual(new BigNumber(101));
    });

    it("completes without an error", async () => {
      const account = stored();
      const sync$ = makeSync({
        getAccountShape: () => Promise.resolve({ id: account.id, readiness: restricted }),
      })(account, {} as SyncConfig);

      await expect(lastValueFrom(sync$)).resolves.toEqual(expect.any(Function));
    });
  });

  describe("shouldMergeOps", () => {
    const op = (id: string, date: string) =>
      ({ id, hash: id, type: "IN", date: new Date(date), value: new BigNumber(1) }) as Operation;

    const syncedOperationIds = async (shouldMergeOps?: (account: Account) => Promise<boolean>) => {
      const account = createAccount({
        id: "js:2:bitcoin::",
        operations: [op("stored", "2024-05-12T17:04:12")],
      });
      const sync$ = makeSync({
        getAccountShape: () => Promise.resolve({ operations: [op("new", "2024-05-13T17:04:12")] }),
        ...(shouldMergeOps && { shouldMergeOps }),
      })(account, {} as SyncConfig);
      const updater = await firstValueFrom(sync$);

      return updater(account).operations.map(o => o.id);
    };

    it("merges the stored operations by default", async () => {
      await expect(syncedOperationIds()).resolves.toEqual(["new", "stored"]);
    });

    it("keeps only the shape's operations when the account opts out", async () => {
      const shouldMergeOps = jest.fn().mockResolvedValue(false);

      await expect(syncedOperationIds(shouldMergeOps)).resolves.toEqual(["new"]);
      expect(shouldMergeOps).toHaveBeenCalledTimes(1);
      expect(shouldMergeOps).toHaveBeenCalledWith(
        expect.objectContaining({ id: "js:2:bitcoin::" }),
      );
    });

    it("resolves the merge decision before starting the account shape", async () => {
      const calls: string[] = [];
      const sync$ = makeSync({
        getAccountShape: () => {
          calls.push("getAccountShape");
          return Promise.resolve({});
        },
        shouldMergeOps: async () => {
          calls.push("shouldMergeOps");
          return false;
        },
      })(createAccount({ id: "js:2:bitcoin::" }), {} as SyncConfig);

      await firstValueFrom(sync$);

      expect(calls).toEqual(["shouldMergeOps", "getAccountShape"]);
    });

    it("respects explicit used: false from getAccountShape even when subAccounts are present", async () => {
      const initial = createAccount({ id: "js:2:bitcoin::", used: false });
      const sync$ = makeSync({
        getAccountShape: () =>
          Promise.resolve({
            used: false,
            subAccounts: [
              {
                type: "TokenAccount",
                id: "token-1",
                parentId: initial.id,
                balance: new BigNumber(0),
                spendableBalance: new BigNumber(0),
                operationsCount: 0,
                operations: [],
                pendingOperations: [],
                creationDate: new Date(),
                balanceHistoryCache: createEmptyHistoryCache(),
                swapHistory: [],
              } as unknown as NonNullable<Account["subAccounts"]>[number],
            ],
          }),
      })(initial, {} as SyncConfig);

      const updater = await firstValueFrom(sync$);
      expect(updater(initial).used).toBe(false);
    });
  });
});

describe("makeScanAccounts", () => {
  it("calls postSync with initial and final account", async () => {
    // Given
    const addressResolver = {
      address: "address",
      path: "m/44'/0'/0'/0/0",
      publicKey: "publicKey",
    };
    const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;

    const postSync = jest.fn((_initial, synced) => ({
      ...synced,
      // inject a custom field to assert transformation took place
      blockHeight: 1234,
    }));

    const scanAccounts = makeScanAccounts({
      getAccountShape: () =>
        Promise.resolve({
          id: "acc-id", // mandatory
          balanceHistoryCache: createEmptyHistoryCache(),
        }),
      getAddressFn: () => Promise.resolve(addressResolver),
      postSync,
    });

    // When
    const result = await firstValueFrom(
      scanAccounts({
        currency,
        deviceId: "deviceId",
        syncConfig: { paginationConfig: {} },
      }),
    );

    // Then
    expect(result.account.blockHeight).toBe(1234);
    expect(postSync).toHaveBeenCalledTimes(1);
    const [initialArg, syncedArg] = postSync.mock.calls[0];
    // initial account should not yet have blockHeight 1234
    expect(initialArg.blockHeight).toBe(0);
    // synced account is the version before postSync transformation (blockHeight still 0 there)
    expect(syncedArg.blockHeight).toBe(0);
  });

  it("gives discovered accounts the default balance row", async () => {
    const scanAccounts = makeScanAccounts({
      getAccountShape: () =>
        Promise.resolve({
          id: "1234",
          balance: new BigNumber(7),
          spendableBalance: new BigNumber(5),
          balances: [{ value: new BigNumber(999), pool: "stale" }],
          balanceHistoryCache: createEmptyHistoryCache(),
        }),
      getAddressFn: () => Promise.resolve({ address: "a", path: "p", publicKey: "k" }),
    });

    const result = await firstValueFrom(
      scanAccounts({
        currency: getCryptoCurrencyById("algorand") as unknown as CryptoCurrency,
        deviceId: "deviceId",
        syncConfig: { paginationConfig: {} },
      }),
    );

    expect(result.account.balances).toEqual([
      { value: new BigNumber(7), locked: new BigNumber(2) },
    ]);
  });

  it("gives discovered accounts the rows the family produces", async () => {
    const rows = [
      { value: new BigNumber(4), pool: "a" },
      { value: new BigNumber(3), pool: "b", private: true },
    ];
    const getAccountBalances = jest.fn(() => ({ account: rows }));
    const scanAccounts = makeScanAccounts({
      getAccountShape: () =>
        Promise.resolve({
          id: "1234",
          balance: new BigNumber(7),
          spendableBalance: new BigNumber(7),
          balanceHistoryCache: createEmptyHistoryCache(),
        }),
      getAddressFn: () => Promise.resolve({ address: "a", path: "p", publicKey: "k" }),
      getAccountBalances,
    });

    const result = await firstValueFrom(
      scanAccounts({
        currency: getCryptoCurrencyById("algorand") as unknown as CryptoCurrency,
        deviceId: "deviceId",
        syncConfig: { paginationConfig: {} },
      }),
    );

    expect(getAccountBalances).toHaveBeenCalledTimes(1);
    expect(result.account.balances).toEqual(rows);
  });

  it("returns the first account found when there is no one used previously", async () => {
    // Given
    const addressResolver = {
      address: "address",
      path: "path",
      publicKey: "publicKey",
    };
    const syncConfig = {
      paginationConfig: {},
    };
    const deviceId = "deviceId";
    const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;

    // When
    const scanAccounts = makeScanAccounts({
      getAccountShape: (accountShape, config) => {
        expect(config).toBe(syncConfig);
        expect(accountShape.currency).toBe(currency);
        expect(accountShape.address).toBe(addressResolver.address);
        expect(accountShape.derivationPath).toBe(addressResolver.path);
        expect(accountShape.deviceId).toBe(deviceId);
        return Promise.resolve({
          id: "1234",
          balanceHistoryCache: createEmptyHistoryCache(),
        });
      },
      getAddressFn: (_deviceId, _addressOpt) => Promise.resolve(addressResolver),
    });

    // Then
    const result = await firstValueFrom(
      scanAccounts({
        currency,
        deviceId,
        syncConfig,
      }),
    );

    expect(result).toEqual({
      account: {
        id: "1234",
        balance: new BigNumber("0"),
        balanceHistoryCache: createEmptyHistoryCache(),
        balances: [{ value: new BigNumber("0") }],
        blockHeight: 0,
        creationDate: expect.any(Date),
        currency,
        derivationMode: "",
        freshAddress: addressResolver.address,
        freshAddressPath: addressResolver.path,
        index: 0,
        lastSyncDate: expect.any(Date),
        operations: [],
        operationsCount: 0,
        pendingOperations: [],
        seedIdentifier: addressResolver.publicKey,
        spendableBalance: new BigNumber("0"),
        swapHistory: [],
        type: "Account",
        used: false,
      },
      type: "discovered",
    });
  });

  it("passes the derivation mode to the seed identifier probe only", async () => {
    const currency = getCryptoCurrencyById("tezos") as unknown as CryptoCurrency;
    const getAddressFn = jest.fn((_deviceId: string, { path }: { path: string }) =>
      Promise.resolve({ address: `tz-${path}`, path, publicKey: `pk-${path}` }),
    );
    const scanAccounts = makeScanAccounts({
      getAccountShape: () => Promise.resolve({ id: "tezbox-account" }),
      getAddressFn,
    });

    await firstValueFrom(
      scanAccounts({
        currency,
        deviceId: "deviceId",
        scheme: "tezbox",
        syncConfig: { paginationConfig: {} },
      }),
    );

    expect(getAddressFn.mock.calls.map(([, options]) => options)).toEqual([
      { currency, path: "44'/1729'/0'", derivationMode: "tezbox" },
      { currency, path: "44'/1729'/0'/0'" },
    ]);
  });

  it("throws an error when the GetAccountShape does not return an id", async () => {
    // Given
    const addressResolver = {
      address: "address",
      path: "path",
      publicKey: "publicKey",
    };

    // When
    const scanAccounts = makeScanAccounts({
      getAccountShape: () =>
        Promise.resolve({
          balanceHistoryCache: createEmptyHistoryCache(),
        }),
      getAddressFn: (_deviceId, _addressOpt) => Promise.resolve(addressResolver),
    });

    // Then
    expect(
      firstValueFrom(
        scanAccounts({
          currency: getCryptoCurrencyById("algorand") as unknown as CryptoCurrency,
          deviceId: "deviceId",
          syncConfig: {
            paginationConfig: {},
          },
        }),
      ),
    ).rejects.toThrow("account ID must be provided");
  });

  it("throws an error when the GetAccountShape returns an incorrect balance", async () => {
    // Given
    const addressResolver = {
      address: "address",
      path: "path",
      publicKey: "publicKey",
    };

    // When
    const scanAccounts = makeScanAccounts({
      getAccountShape: () =>
        Promise.resolve({
          id: "1234",
          balance: new BigNumber(NaN),
          balanceHistoryCache: createEmptyHistoryCache(),
        }),
      getAddressFn: (_deviceId, _addressOpt) => Promise.resolve(addressResolver),
    });

    // Then
    expect(
      firstValueFrom(
        scanAccounts({
          currency: getCryptoCurrencyById("algorand") as unknown as CryptoCurrency,
          deviceId: "deviceId",
          syncConfig: {
            paginationConfig: {},
          },
        }),
      ),
    ).rejects.toThrow("invalid balance NaN");
  });

  it.each([
    {
      balance: new BigNumber(1_000_000),
      operationsCount: 0,
    },
    {
      balance: new BigNumber(0),
      operationsCount: 1,
    },
    {
      balance: new BigNumber(0),
      operations: [{}] as Operation[],
    },
    {
      balance: new BigNumber(0),
      operationsCount: 0,
      subAccounts: [{}] as TokenAccount[],
    },
  ])("returns an account flag as used", async account => {
    // Given
    const addressResolver = {
      address: "address",
      path: "path",
      publicKey: "publicKey",
    };
    const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;

    // When
    const scanAccounts = makeScanAccounts({
      getAccountShape: () =>
        Promise.resolve({
          ...account,
          id: "1234",
          balanceHistoryCache: createEmptyHistoryCache(),
        }),
      getAddressFn: (_deviceId, _addressOpt) => Promise.resolve(addressResolver),
    });

    // Then
    const result = await firstValueFrom(
      scanAccounts({
        currency,
        deviceId: "deviceId",
        syncConfig: {
          paginationConfig: {},
        },
      }),
    );

    expect(result.account.used).toBe(true);
  });

  it.each([
    {
      account: {
        balance: new BigNumber(0),
      },
      expectedUsed: false,
    },
    {
      account: {
        balance: new BigNumber(0),
        used: true,
      },
      expectedUsed: true,
    },
    {
      account: {
        balance: new BigNumber(1_000_000),
        used: false,
      },
      expectedUsed: false,
    },
    {
      account: {
        balance: new BigNumber(1_000_000),
      },
      expectedUsed: true,
    },
  ])(
    "overrides the used flag only if not returned by the getAccountShape",
    async ({ account, expectedUsed }) => {
      // Given
      const addressResolver = {
        address: "address",
        path: "path",
        publicKey: "publicKey",
      };
      const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;

      // When
      const scanAccounts = makeScanAccounts({
        getAccountShape: () =>
          Promise.resolve({
            ...account,
            id: "1234",
            balanceHistoryCache: createEmptyHistoryCache(),
          }),
        getAddressFn: (_deviceId, _addressOpt) => Promise.resolve(addressResolver),
      });

      // Then
      const result = await firstValueFrom(
        scanAccounts({
          currency,
          deviceId: "deviceId",
          syncConfig: {
            paginationConfig: {},
          },
        }),
      );

      expect(result.account.used).toEqual(expectedUsed);
    },
  );

  it("returns all accounts found until the first not used yet", done => {
    // Given
    const addressResolver = {
      address: "address",
      path: "path",
      publicKey: "publicKey",
    };

    const USED_ACCOUNT_NUMN = 2;
    let scanCall = 0;
    const scanAccounts = makeScanAccounts({
      getAccountShape: () => {
        scanCall++;
        const used = scanCall > USED_ACCOUNT_NUMN ? false : true;
        return Promise.resolve({
          used,
          id: `1234${scanCall}`,
          balanceHistoryCache: createEmptyHistoryCache(),
        });
      },
      getAddressFn: (_deviceId, _addressOpt) => Promise.resolve(addressResolver),
    });

    // When
    let subscribeCalled = 0;
    scanAccounts({
      currency: getCryptoCurrencyById("algorand") as unknown as CryptoCurrency,
      deviceId: "deviceId",
      syncConfig: {
        paginationConfig: {},
      },
    }).subscribe({
      // Then
      next: ({ account, type }) => {
        subscribeCalled++;
        expect(type).toEqual("discovered");
        expect(["12341", "12342", "12343"]).toContain(account.id);
        if (account.id === "12343") {
          expect(account.used).toBeFalsy();
        } else {
          expect(account.used).toBeTruthy();
        }
      },
      complete: () => {
        try {
          // Expect that the 3 account have been found, 2 existing one + the usuned one
          expect(subscribeCalled).toEqual(USED_ACCOUNT_NUMN + 1);
          done();
        } catch (e) {
          done(e);
        }
      },
    });
  });

  it("emits discovered event before complete", async () => {
    const addressResolver = {
      address: "address",
      path: "path",
      publicKey: "publicKey",
    };
    const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;
    const events: Array<{ type: string; account?: Account }> = [];
    const scanAccounts = makeScanAccounts({
      getAccountShape: info =>
        Promise.resolve({
          id: `acc-${info.index}`,
          balanceHistoryCache: createEmptyHistoryCache(),
        }),
      getAddressFn: () => Promise.resolve(addressResolver),
    });
    await new Promise<void>((resolve, reject) => {
      scanAccounts({
        currency,
        deviceId: "deviceId",
        syncConfig: { paginationConfig: {} },
      }).subscribe({
        next: event => events.push(event),
        complete: () => resolve(),
        error: reject,
      });
    });
    const discovered = events.filter(e => e.type === "discovered");
    expect(discovered.length).toBeGreaterThan(0);
    expect(discovered.map(e => e.account?.id)).toContain("acc-0");
    const lastEvent = events[events.length - 1];
    expect(lastEvent.type).toBe("discovered");
  });

  it("accepts Observable from getAccountShape", async () => {
    const addressResolver = {
      address: "address",
      path: "path",
      publicKey: "publicKey",
    };
    const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;
    const scanAccounts = makeScanAccounts({
      getAccountShape: () =>
        of({
          id: "obs-acc-id",
          balanceHistoryCache: createEmptyHistoryCache(),
        }),
      getAddressFn: () => Promise.resolve(addressResolver),
    });
    const result = await firstValueFrom(
      scanAccounts({
        currency,
        deviceId: "deviceId",
        syncConfig: { paginationConfig: {} },
      }),
    );
    expect(result.type).toBe("discovered");
    expect(result.account.id).toBe("obs-acc-id");
  });

  it("handles multi-emission Observable from getAccountShape", async () => {
    const addressResolver = {
      address: "address",
      path: "path",
      publicKey: "publicKey",
    };
    const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;
    const events: Array<{ type: string; account?: Account }> = [];
    const scanAccounts = makeScanAccounts({
      getAccountShape: (info: AccountShapeInfo) =>
        new Observable(subscriber => {
          subscriber.next({
            id: `multi-obs-acc-${info.index}-intermediate`,
            balanceHistoryCache: createEmptyHistoryCache(),
          });
          subscriber.next({
            id: `multi-obs-acc-${info.index}-final`,
            balanceHistoryCache: createEmptyHistoryCache(),
          });
          subscriber.complete();
        }),
      getAddressFn: () => Promise.resolve(addressResolver),
    });
    await new Promise<void>((resolve, reject) => {
      scanAccounts({
        currency,
        deviceId: "deviceId",
        syncConfig: { paginationConfig: {} },
      }).subscribe({
        next: event => events.push(event),
        complete: () => resolve(),
        error: reject,
      });
    });
    const discovered = events.filter(e => e.type === "discovered");
    expect(discovered.length).toBeGreaterThan(0);
    const firstDiscovered = discovered[0];
    expect(firstDiscovered.account?.id).toBe("multi-obs-acc-0-final");
  });
  it("propagates error when getAccountShape Observable errors", async () => {
    const addressResolver = {
      address: "address",
      path: "path",
      publicKey: "publicKey",
    };
    const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;
    const scanAccounts = makeScanAccounts({
      getAccountShape: () => throwError(() => new Error("Observable shape error")),
      getAddressFn: () => Promise.resolve(addressResolver),
    });
    await expect(
      firstValueFrom(
        scanAccounts({
          currency,
          deviceId: "deviceId",
          syncConfig: { paginationConfig: {} },
        }),
      ),
    ).rejects.toThrow("Observable shape error");
  });

  it("when empty account skip is hit, continues to next derivation mode and still emits accounts", async () => {
    const currency = getCryptoCurrencyById("ethereum") as unknown as CryptoCurrency;
    const resolversByPath: Record<string, { address: string; path: string; publicKey: string }> =
      {};
    const getAddressFn = jest.fn((_deviceId: string, opts: { path: string }) => {
      const path = opts.path;
      if (!resolversByPath[path]) {
        resolversByPath[path] = {
          address: `0x${path.slice(-8)}`,
          path,
          publicKey: `pk-${path}`,
        };
      }
      return Promise.resolve(resolversByPath[path]);
    });
    const scanAccounts = makeScanAccounts({
      getAccountShape: info => {
        if (info.derivationMode === "ethM") {
          return Promise.resolve({
            id: `ethM-${info.index}`,
            used: false,
            balanceHistoryCache: createEmptyHistoryCache(),
          });
        }
        return Promise.resolve({
          id: "ethMM-account",
          used: true,
          balanceHistoryCache: createEmptyHistoryCache(),
        });
      },
      getAddressFn,
    });
    const events: Array<{ type: string; account?: Account }> = [];
    await new Promise<void>((resolve, reject) => {
      scanAccounts({
        currency,
        deviceId: "deviceId",
        syncConfig: { paginationConfig: {} },
      }).subscribe({
        next: e => events.push(e),
        complete: () => resolve(),
        error: reject,
      });
    });
    const discovered = events.filter(e => e.type === "discovered");
    expect(discovered.length).toBeGreaterThanOrEqual(1);
    const ethMMAccount = discovered.find(e => e.account?.id === "ethMM-account");
    expect(ethMMAccount).toBeDefined();
    expect(ethMMAccount!.account!.used).toBe(true);
  });

  it("crosses an empty gap to reach a later used account and offers only the first empty account", async () => {
    // Bitcoin segwit modes use KEYCHAIN_OBSERVABLE_RANGE as their account gap
    // limit (see getMandatoryEmptyAccountSkip). Set it to 5 so discovery tolerates
    // up to 5 consecutive empty accounts.
    const previousRange = getEnv("KEYCHAIN_OBSERVABLE_RANGE");
    setEnv("KEYCHAIN_OBSERVABLE_RANGE", 5);
    try {
      const currency = getCryptoCurrencyById("bitcoin") as unknown as CryptoCurrency;
      const getAddressFn = (_deviceId: string, opts: { path: string }) =>
        Promise.resolve({
          address: `bc1${opts.path}`,
          path: opts.path,
          publicKey: `pk-${opts.path}`,
        });
      // Within native_segwit: indices 0,1 used, 2..4 empty, 5 used again, then empty.
      const usedIndexes = new Set([0, 1, 5]);
      const scanAccounts = makeScanAccounts({
        getAccountShape: info => {
          const used =
            info.derivationMode === "native_segwit" ? usedIndexes.has(Number(info.index)) : false;
          return Promise.resolve({
            id: `${info.derivationMode || "legacy"}-${info.index}`,
            used,
            balanceHistoryCache: createEmptyHistoryCache(),
          });
        },
        getAddressFn,
      });
      const events: Array<{ type: string; account?: Account }> = [];
      await new Promise<void>((resolve, reject) => {
        scanAccounts({
          currency,
          deviceId: "deviceId",
          syncConfig: { paginationConfig: {} },
        }).subscribe({
          next: e => events.push(e),
          complete: () => resolve(),
          error: reject,
        });
      });
      const discovered = events
        .filter(e => e.type === "discovered")
        .map(e => e.account!)
        .filter(a => a.id.startsWith("native_segwit-"));
      // All used accounts are discovered, including the one past the empty gap (index 5).
      expect(
        discovered
          .filter(a => a.used)
          .map(a => a.id)
          .sort(),
      ).toEqual(["native_segwit-0", "native_segwit-1", "native_segwit-5"]);
      // Only ONE empty account is offered as creatable, and it is the first empty index (2).
      const empty = discovered.filter(a => !a.used);
      expect(empty).toHaveLength(1);
      expect(empty[0].id).toBe("native_segwit-2");
    } finally {
      setEnv("KEYCHAIN_OBSERVABLE_RANGE", previousRange);
    }
  });

  describe("per-currency gap limit", () => {
    // Scans the default derivation mode and returns the discovered accounts and every
    // index the scan fetched, to assert where it stopped.
    const scan = async (currencyId: string, usedIndexes: Set<number>) => {
      const currency = getCryptoCurrencyById(currencyId) as unknown as CryptoCurrency;
      const getAddressFn = (_deviceId: string, opts: { path: string }) =>
        Promise.resolve({
          address: `0x${opts.path}`,
          path: opts.path,
          publicKey: `pk-${opts.path}`,
        });
      const scannedIndexes: number[] = [];
      const scanAccounts = makeScanAccounts({
        getAccountShape: info => {
          const isDefaultMode = info.derivationMode === "";
          if (isDefaultMode) scannedIndexes.push(Number(info.index));
          return Promise.resolve({
            id: `${currencyId}-${info.derivationMode || "default"}-${info.index}`,
            used: isDefaultMode && usedIndexes.has(Number(info.index)),
            balanceHistoryCache: createEmptyHistoryCache(),
          });
        },
        getAddressFn,
      });
      const events: Array<{ type: string; account?: Account }> = [];
      await new Promise<void>((resolve, reject) => {
        scanAccounts({
          currency,
          deviceId: "deviceId",
          syncConfig: { paginationConfig: {} },
        }).subscribe({
          next: e => events.push(e),
          complete: () => resolve(),
          error: reject,
        });
      });
      const discovered = events
        .filter(e => e.type === "discovered")
        .map(e => e.account!)
        .filter(a => a.id.startsWith(`${currencyId}-default-`));
      return {
        used: discovered.filter(a => a.used).map(a => a.id),
        empty: discovered.filter(a => !a.used).map(a => a.id),
        scannedIndexes,
      };
    };
    const range = (from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => from + i);

    it("finds a hypercore account after exactly 10 empty indexes", async () => {
      const result = await scan("hypercore", new Set([10]));

      expect(result.used).toEqual(["hypercore-default-10"]);
      expect(result.empty).toEqual(["hypercore-default-0"]);
      expect(result.scannedIndexes).toEqual(range(0, 21));
    });

    it("crosses several hypercore gaps of up to 10 empty indexes", async () => {
      const result = await scan("hypercore", new Set([3, 14]));

      expect(result.used).toEqual(["hypercore-default-3", "hypercore-default-14"]);
      expect(result.empty).toEqual(["hypercore-default-0"]);
    });

    it("stops the hypercore scan after 10 empty indexes", async () => {
      const result = await scan("hypercore", new Set([11]));

      expect(result.used).toEqual([]);
      expect(result.empty).toEqual(["hypercore-default-0"]);
      expect(result.scannedIndexes).toEqual(range(0, 10));
    });

    it("keeps stopping at the first empty index for other currencies", async () => {
      const result = await scan("arbitrum", new Set([1]));

      expect(result.used).toEqual([]);
      expect(result.empty).toEqual(["arbitrum-default-0"]);
      expect(result.scannedIndexes).toEqual([0]);
    });
  });

  it("does not call complete when subscription is unsubscribed before scan finishes", async () => {
    const addressResolver = {
      address: "address",
      path: "path",
      publicKey: "publicKey",
    };
    const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;
    let resolveFirstShape: (value: Partial<Account>) => void;
    const firstShapePromise = new Promise<Partial<Account>>(resolve => {
      resolveFirstShape = resolve;
    });
    const completeSpy = jest.fn();
    const scanAccounts = makeScanAccounts({
      getAccountShape: () => firstShapePromise,
      getAddressFn: () => Promise.resolve(addressResolver),
    });
    const sub = scanAccounts({
      currency,
      deviceId: "deviceId",
      syncConfig: { paginationConfig: {} },
    }).subscribe({
      next: () => {},
      complete: completeSpy,
      error: () => {},
    });
    sub.unsubscribe();
    resolveFirstShape!({
      id: "late-acc",
      balanceHistoryCache: createEmptyHistoryCache(),
    });
    await new Promise(r => setImmediate(r));
    expect(completeSpy).not.toHaveBeenCalled();
  });
});

describe("makeScanAccounts with getAddressLookup", () => {
  const scan = (scanAccounts: ReturnType<typeof makeScanAccounts>, currency: CryptoCurrency) =>
    lastValueFrom(
      scanAccounts({ currency, deviceId: "deviceId", syncConfig: { paginationConfig: {} } }).pipe(
        toArray(),
      ),
    );
  const usedShape = (info: AccountShapeInfo) =>
    Promise.resolve({
      id: `acc-${info.address}`,
      used: true,
      balanceHistoryCache: createEmptyHistoryCache(),
    });
  const getAddressFn = (_deviceId: string, opts: { path: string }) =>
    Promise.resolve({ address: `device-${opts.path}`, path: opts.path, publicKey: "pk" });

  it("offers every address the key controls, then stops when the path repeats", async () => {
    const currency = getCryptoCurrencyById("hedera") as unknown as CryptoCurrency;
    const getAddresses = jest.fn().mockResolvedValue(["0.0.1", "0.0.2"]);
    const scanAccounts = makeScanAccounts({
      getAccountShape: usedShape,
      getAddressFn,
      getAddressLookup: async () => ({ getAddresses, keyControlsAccount: () => true }),
    });

    const events = await scan(scanAccounts, currency);

    expect(events.map(e => e.account.freshAddress)).toEqual(["0.0.1", "0.0.2"]);
    expect(events.map(e => e.account.seedIdentifier)).toEqual(["pk", "pk"]);
    expect(getAddresses).toHaveBeenCalledTimes(1);
    expect(getAddresses).toHaveBeenCalledWith(expect.objectContaining({ publicKey: "pk" }));
  });

  it("offers the addresses queued after an empty one", async () => {
    const currency = getCryptoCurrencyById("hedera") as unknown as CryptoCurrency;
    const scanAccounts = makeScanAccounts({
      getAccountShape: info =>
        Promise.resolve({
          id: `acc-${info.address}`,
          used: info.address !== "0.0.1",
          balanceHistoryCache: createEmptyHistoryCache(),
        }),
      getAddressFn,
      getAddressLookup: async () => ({
        getAddresses: async () => ["0.0.1", "0.0.2"],
        keyControlsAccount: () => true,
      }),
    });

    const events = await scan(scanAccounts, currency);

    expect(events.map(e => [e.account.freshAddress, e.account.used])).toEqual([
      ["0.0.1", false],
      ["0.0.2", true],
    ]);
  });

  it("ends the scan when the key controls no address", async () => {
    const currency = getCryptoCurrencyById("hedera") as unknown as CryptoCurrency;
    const getAccountShape = jest.fn(usedShape);
    const scanAccounts = makeScanAccounts({
      getAccountShape,
      getAddressFn,
      getAddressLookup: async () => ({
        getAddresses: async () => [],
        keyControlsAccount: () => true,
      }),
    });

    const events = await scan(scanAccounts, currency);

    expect(events).toEqual([]);
    expect(getAccountShape).not.toHaveBeenCalled();
  });

  it("looks up the next key when the derivation scheme iterates accounts", async () => {
    const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;
    const getAddresses = jest
      .fn()
      .mockResolvedValueOnce(["first"])
      .mockResolvedValueOnce(["second"])
      .mockResolvedValue([]);
    const scanAccounts = makeScanAccounts({
      getAccountShape: usedShape,
      getAddressFn,
      getAddressLookup: async () => ({ getAddresses, keyControlsAccount: () => true }),
    });

    const events = await scan(scanAccounts, currency);

    expect(events.map(e => e.account.freshAddress)).toEqual(["first", "second"]);
    expect(getAddresses).toHaveBeenCalledTimes(3);
    expect(getAddresses.mock.calls.map(([derived]) => derived.path)).toEqual([
      "44'/283'/0'/0/0",
      "44'/283'/1'/0/0",
      "44'/283'/2'/0/0",
    ]);
  });

  it("starts looking up keys at the derivation mode start index", async () => {
    const currency = getCryptoCurrencyById("stacks") as unknown as CryptoCurrency;
    const getAddresses = jest.fn().mockResolvedValueOnce(["first"]).mockResolvedValue([]);
    const scanAccounts = makeScanAccounts({
      getAccountShape: usedShape,
      getAddressFn,
      getAddressLookup: async () => ({ getAddresses, keyControlsAccount: () => true }),
    });

    await scan(scanAccounts, currency);

    expect(getAddresses.mock.calls[0][0].path).toBe("44'/5757'/0'/0/1");
  });

  it("uses the device address when the currency has no lookup", async () => {
    const currency = getCryptoCurrencyById("algorand") as unknown as CryptoCurrency;
    const scanAccounts = makeScanAccounts({
      getAccountShape: info =>
        Promise.resolve({
          id: `acc-${info.index}`,
          balanceHistoryCache: createEmptyHistoryCache(),
        }),
      getAddressFn,
      getAddressLookup: async () => undefined,
    });

    const [first] = await scan(scanAccounts, currency);

    expect(first.account.freshAddress).toBe(`device-${first.account.freshAddressPath}`);
  });
});

describe("makeAccountBridgeReceive", () => {
  const lookupAccount = () => createAccount({ freshAddress: "0.0.1" });
  const deviceResult = { address: "device-address", path: "44/3030", publicKey: "pk" };
  const getAddressFn = () => Promise.resolve(deviceResult);

  describe("with an address lookup", () => {
    it.each([true, false])(
      "returns the account address, not the device one (verify: %s)",
      async verify => {
        const receive = makeAccountBridgeReceive(getAddressFn, {
          getAddressLookup: async () => ({
            getAddresses: async () => [],
            keyControlsAccount: () => true,
          }),
        });

        const result = await firstValueFrom(
          receive(lookupAccount(), { verify, deviceId: "deviceId" }),
        );

        expect(result).toEqual({ ...deviceResult, address: "0.0.1" });
      },
    );

    it("rejects a device whose key does not control the account", async () => {
      const account = lookupAccount();
      const keyControlsAccount = jest.fn(() => false);
      const receive = makeAccountBridgeReceive(getAddressFn, {
        getAddressLookup: async () => ({ getAddresses: async () => [], keyControlsAccount }),
      });

      await expect(
        firstValueFrom(receive(account, { verify: true, deviceId: "deviceId" })),
      ).rejects.toBeInstanceOf(WrongDeviceForAccount);
      expect(keyControlsAccount).toHaveBeenCalledTimes(1);
      expect(keyControlsAccount).toHaveBeenCalledWith("pk", account);
    });

    it("skips the key check without verify", async () => {
      const keyControlsAccount = jest.fn(() => false);
      const receive = makeAccountBridgeReceive(getAddressFn, {
        getAddressLookup: async () => ({ getAddresses: async () => [], keyControlsAccount }),
      });

      await firstValueFrom(receive(lookupAccount(), { verify: false, deviceId: "deviceId" }));

      expect(keyControlsAccount).not.toHaveBeenCalled();
    });
  });

  describe("without an address lookup", () => {
    const receive = makeAccountBridgeReceive(getAddressFn, {
      getAddressLookup: async () => undefined,
    });

    it("returns the device result when it matches the account address", async () => {
      const matching = createAccount({ freshAddress: "device-address" });

      const result = await firstValueFrom(
        receive(matching, { verify: true, deviceId: "deviceId" }),
      );

      expect(result).toBe(deviceResult);
    });

    it("rejects a device address that differs from the account address", async () => {
      await expect(
        firstValueFrom(receive(lookupAccount(), { verify: true, deviceId: "deviceId" })),
      ).rejects.toBeInstanceOf(WrongDeviceForAccount);
    });
  });
});

describe("mergeOps", () => {
  const op = (transactionSequenceNumber?: BigNumber) =>
    ({
      id: "op-1",
      hash: "0xhash",
      type: "FEES",
      value: new BigNumber(1),
      fee: new BigNumber(1),
      blockHeight: 42,
      date: new Date("2026-08-13T09:34:00Z"),
      senders: ["0xfrom"],
      recipients: ["0xto"],
      transactionSequenceNumber,
    }) as Operation;

  it("replaces an operation re-read with the same id once its fee is known", () => {
    const stored = { ...op(undefined), fee: new BigNumber(0) } as Operation;
    const reread = { ...op(undefined), fee: new BigNumber(23) } as Operation;

    const merged = mergeOps([stored], [reread]);

    expect(merged).toHaveLength(1);
    expect(merged[0].fee.toFixed()).toBe("23");
  });

  it("replaces an operation re-read with the same id once its failure is known", () => {
    const stored = { ...op(undefined), fee: new BigNumber(23) } as Operation;
    const reread = { ...op(undefined), fee: new BigNumber(23), hasFailed: true } as Operation;

    const merged = mergeOps([stored], [reread]);

    expect(merged).toHaveLength(1);
    expect(merged[0].hasFailed).toBe(true);
  });

  it("keeps the stored operation when only an absent and a false failure flag differ", () => {
    const existing = [{ ...op(undefined), hasFailed: false } as Operation];

    expect(mergeOps(existing, [op(undefined)])).toBe(existing);
  });

  it("backfills an operation stored without a sequence number", () => {
    const [merged] = mergeOps([op(undefined)], [op(new BigNumber(313))]);

    expect(merged.transactionSequenceNumber).toEqual(new BigNumber(313));
  });

  it("does not erase a stored sequence number with a fetch that reports none", () => {
    const existing = [op(new BigNumber(313))];

    expect(mergeOps(existing, [op(undefined)])).toBe(existing);
  });

  it("keeps the stored operation when the sequence number is unchanged", () => {
    const existing = [op(new BigNumber(313))];

    expect(mergeOps(existing, [op(new BigNumber(313))])).toBe(existing);
  });
});
describe("mergeOpsKeepingOlder", () => {
  const at = (id: string, time: number) =>
    ({
      id,
      hash: id,
      type: "IN",
      value: new BigNumber(1),
      fee: new BigNumber(0),
      blockHeight: time,
      date: new Date(time),
      senders: [],
      recipients: [],
    }) as unknown as Operation;

  it("keeps fetched operations older than every stored one, newest first", () => {
    const merged = mergeOpsKeepingOlder(
      [at("newer", 2_000), at("stored", 1_000)],
      [at("oldest", 100), at("older", 500), at("older", 500)],
    );

    expect(merged.map(({ id }) => id)).toEqual(["newer", "stored", "older", "oldest"]);
  });

  it("merges like mergeOps when nothing is older", () => {
    const existing = [at("stored", 1_000)];

    expect(mergeOpsKeepingOlder(existing, [at("stored", 1_000)])).toBe(existing);
    expect(mergeOpsKeepingOlder(existing, [at("new", 2_000)]).map(({ id }) => id)).toEqual([
      "new",
      "stored",
    ]);
  });
});

describe("bip32asBuffer", () => {
  it.each([
    {
      name: "Simple",
      derivationPath: "m/44'/1/1/0",
      expectedResult: "048000002c000000010000000100000000",
    },
    {
      name: "Hardened coin type",
      derivationPath: "m/44'/1'/1/0",
      expectedResult: "048000002c800000010000000100000000",
    },
    {
      name: "Hardened account",
      derivationPath: "m/44'/1'/1'/0",
      expectedResult: "048000002c800000018000000100000000",
    },
  ])("converts path for AppCoins with $name case", ({ derivationPath, expectedResult }) => {
    const path = bip32asBuffer(derivationPath);
    expect(path).toEqual(Buffer.from(expectedResult, "hex"));
  });
});

// Call once for all tests the currencies. Relies on real implementation to check also consistency.
const bitcoinCurrency = listCryptoCurrencies(true).find(
  c => c.id === "bitcoin",
)! as unknown as CryptoCurrency;
function createAccount(init: Partial<Account>): Account {
  const currency = bitcoinCurrency;

  return {
    type: "Account",
    id: init.id ?? "12",
    seedIdentifier: "",
    derivationMode: "",
    index: 0,
    freshAddress: "",
    freshAddressPath: "",
    used: true,
    balance: new BigNumber(0),
    spendableBalance: new BigNumber(0),
    creationDate: init.creationDate ?? new Date(),
    blockHeight: 0,
    currency,
    operationsCount: 0,
    operations: [],
    pendingOperations: [],
    lastSyncDate: new Date(),
    // subAccounts: [],
    balanceHistoryCache: createEmptyHistoryCache(),
    swapHistory: [],
    ...init,
  };
}
