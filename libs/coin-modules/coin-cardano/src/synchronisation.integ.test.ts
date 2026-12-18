import { getSyncHash } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { AccountShapeInfo } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import type { Operation, ScanAccountEvent } from "@ledgerhq/types-live";
import { lastValueFrom, reduce, toArray } from "rxjs";
import { createBridges } from "./bridge";
import type { CardanoSigner } from "./signer";
import { cardanoTestnetCoinConfig, createMockContext } from "./fixtures/config";
import { makeGetAccountShape } from "./synchronisation";
import { ACCOUNT_KEYS, TOKEN } from "./test/fixtures";
import type { CardanoAccount } from "./types";

const signerContext = (() => {
  throw new Error("the signer is not expected: the xpub is provided");
}) as unknown as SignerContext<CardanoSigner>;

const withTokenOperations = (account: CardanoAccount, operations: Operation[]) => ({
  ...account,
  subAccounts: account.subAccounts?.map((subAccount, index) =>
    index === 0 ? { ...subAccount, operations } : subAccount,
  ),
});

const xpub = ACCOUNT_KEYS[0].publicKeyHex + ACCOUNT_KEYS[0].chainCodeHex;

const syncWithRange = (
  keychainObservableRange: number,
  initialAccount: Partial<CardanoAccount> | undefined,
) => {
  const info = {
    currency: getCryptoCurrencyById("cardano_testnet"),
    address: "",
    index: 0,
    initialAccount: { ...initialAccount, xpub },
    derivationPath: "1852'/1815'/0'",
    derivationMode: "cardano",
    deviceId: "device",
  } as unknown as AccountShapeInfo<CardanoAccount>;
  const getAccountShape = makeGetAccountShape(
    signerContext,
    createMockContext(() => ({ ...cardanoTestnetCoinConfig, keychainObservableRange })),
  );
  return getAccountShape(info, { paginationConfig: {}, blacklistedTokenIds: [] });
};

describe("makeGetAccountShape gap limit (integration)", () => {
  let tokensSyncHash: string;
  let syncedWithThree: Awaited<ReturnType<typeof syncWithRange>>;
  let dropOldestOperation: (account: typeof syncedWithThree) => Partial<CardanoAccount>;

  beforeAll(async () => {
    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: async () => undefined,
      getTokensSyncHash: async () => "integration",
    });
    tokensSyncHash = await getSyncHash("cardano_testnet", []);
    syncedWithThree = await syncWithRange(3, undefined);
    dropOldestOperation = account =>
      ({
        ...account,
        operations: (account.operations ?? []).slice(0, -1),
      }) as Partial<CardanoAccount>;
  }, 120_000);

  it("stores the custom gap limit in the sync hash", () => {
    expect(syncedWithThree.syncHash).toBe(`${tokensSyncHash}:3`);
    expect(syncedWithThree.operations?.length).toBeGreaterThan(1);
  });

  it("keeps an incremental sync when the gap limit does not change", async () => {
    const withoutOldest = dropOldestOperation(syncedWithThree);

    const resynced = await syncWithRange(3, withoutOldest);

    expect(resynced.syncHash).toBe(syncedWithThree.syncHash);
    expect(resynced.operations).toHaveLength(withoutOldest.operations?.length ?? -1);
  }, 120_000);

  it.each([
    ["a larger gap limit", 20, (hash: string) => hash],
    ["another custom gap limit", 40, (hash: string) => `${hash}:40`],
  ])(
    "resynchronises from the first block with %s and restores the dropped oldest operation (the fixture has no payment beyond gap 3)",
    async (_label, keychainObservableRange, expectedSyncHash) => {
      const withoutOldest = dropOldestOperation(syncedWithThree);

      const resynced = await syncWithRange(keychainObservableRange, withoutOldest);

      expect(resynced.syncHash).toBe(expectedSyncHash(tokensSyncHash));
      expect(resynced.operations?.map(({ id }) => id)).toEqual(
        syncedWithThree.operations?.map(({ id }) => id),
      );
      expect(resynced.balance).toEqual(syncedWithThree.balance);
    },
    120_000,
  );
});

describe("accountBridge.sync gap limit (integration)", () => {
  const signer: CardanoSigner = {
    getAddress: jest.fn(async ({ path }) => {
      const keys = ACCOUNT_KEYS[Number(/^1852'\/1815'\/(\d+)'/.exec(path)?.[1])];
      return { addressHex: keys.addressHex };
    }),
    getPublicKey: jest.fn(async (accountPath: string) => {
      const keys = ACCOUNT_KEYS[Number(/^1852'\/1815'\/(\d+)'$/.exec(accountPath)?.[1])];
      return { publicKeyHex: keys.publicKeyHex, chainCodeHex: keys.chainCodeHex };
    }),
    getAppVersion: jest.fn(),
    sign: jest.fn(),
  };
  const deviceSignerContext = ((_deviceId: string, fn: (signer: CardanoSigner) => unknown) =>
    fn(signer)) as unknown as SignerContext<CardanoSigner>;
  const syncConfig = { paginationConfig: {}, blacklistedTokenIds: [] };

  const bridgesWithRange = (keychainObservableRange: number) =>
    createBridges(
      deviceSignerContext,
      createMockContext(() => ({ ...cardanoTestnetCoinConfig, keychainObservableRange })),
    );

  const tokensById: Record<string, TokenCurrency> = {};
  const tokenOf = (policyId: string, assetName: string): TokenCurrency => {
    const id = `cardano_testnet/native/${policyId}${assetName}` as TokenCurrency["id"];
    return (tokensById[id] ??= { ...TOKEN, id, contractAddress: `${policyId}${assetName}` });
  };

  beforeAll(() => {
    setCryptoAssetsStore({
      findTokenById: async id => tokensById[id],
      findTokenByAddressInCurrency: async (policyId, _currencyId, assetName) =>
        tokenOf(policyId, assetName ?? ""),
      getTokensSyncHash: async () => "integration",
    });
  });

  const scanFundedAccount = async (): Promise<CardanoAccount> => {
    const events = await lastValueFrom(
      bridgesWithRange(3)
        .currencyBridge.scanAccounts({
          currency: getCryptoCurrencyById("cardano_testnet"),
          deviceId: "device",
          syncConfig,
        })
        .pipe(toArray()),
    );
    const [scanned] = events
      .filter((event): event is Extract<ScanAccountEvent, { type: "discovered" }> => {
        return event.type === "discovered";
      })
      .map(event => event.account as CardanoAccount);
    return scanned;
  };

  const syncWith = (keychainObservableRange: number, stored: CardanoAccount) =>
    lastValueFrom(
      bridgesWithRange(keychainObservableRange)
        .accountBridge.sync(stored, syncConfig)
        .pipe(reduce((current, updater) => updater(current), stored)),
    );

  it("restores the operations older than the stored history (the fixture has no payment beyond gap 3)", async () => {
    const scanned = await scanFundedAccount();
    const withoutOldest = { ...scanned, operations: scanned.operations.slice(0, -1) };

    const synced = await syncWith(20, withoutOldest);

    expect(scanned.operations.length).toBeGreaterThan(1);
    expect(synced.operations.map(({ id }) => id)).toEqual(scanned.operations.map(({ id }) => id));
  }, 240_000);

  it("keeps the stored history identical on an incremental sync", async () => {
    const scanned = await scanFundedAccount();
    const resyncWindowStart = (scanned.operations[0].blockHeight ?? 0) + 1 - 90;
    const belowWindow = scanned.operations.filter(op => (op.blockHeight ?? 0) < resyncWindowStart);

    const synced = await syncWith(3, scanned);

    expect(belowWindow.length).toBeGreaterThan(0);
    expect({
      ids: synced.operations.map(({ id }) => id),
      sameReferences: synced.operations.every((op, index) => op === scanned.operations[index]),
      syncHash: synced.syncHash,
      balance: synced.balance.toString(),
    }).toEqual({
      ids: scanned.operations.map(({ id }) => id),
      sameReferences: true,
      syncHash: scanned.syncHash,
      balance: scanned.balance.toString(),
    });
  }, 240_000);

  it("keeps a stored operation inside the resync window that the explorer no longer reports", async () => {
    const scanned = await scanFundedAccount();
    const [newest, ...older] = scanned.operations;
    const ghost = { ...newest, id: "ghost-op", hash: "ghost-hash" };

    const synced = await syncWith(3, { ...scanned, operations: [newest, ghost, ...older] });

    expect(synced.operations.map(({ id }) => id)).toEqual([
      newest.id,
      ghost.id,
      ...older.map(({ id }) => id),
    ]);
  }, 240_000);

  it("restores a token operation older than the stored token history when the gap limit changes", async () => {
    const scanned = await scanFundedAccount();
    const [tokenOperation] = scanned.subAccounts?.[0].operations ?? [];
    const newerStored: Operation = {
      ...tokenOperation,
      id: "newer-token-op",
      hash: "newer-token-hash",
      blockHeight: (tokenOperation.blockHeight ?? 0) + 1,
      date: new Date(tokenOperation.date.getTime() + 1000),
    };

    const synced = await syncWith(20, withTokenOperations(scanned, [newerStored]));

    expect(synced.subAccounts?.[0].operations.map(({ id }) => id)).toEqual([
      newerStored.id,
      tokenOperation.id,
    ]);
  }, 240_000);

  it("keeps the token history identical on an incremental sync", async () => {
    const scanned = await scanFundedAccount();

    const synced = await syncWith(3, scanned);

    expect({
      ids: synced.subAccounts?.[0].operations.map(({ id }) => id),
      sameReferences: synced.subAccounts?.[0].operations.every(
        (op, index) => op === scanned.subAccounts?.[0].operations[index],
      ),
    }).toEqual({
      ids: scanned.subAccounts?.[0].operations.map(({ id }) => id),
      sameReferences: true,
    });
  }, 240_000);
});
