import { getSyncHash } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { AccountShapeInfo } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { CardanoSigner } from "./signer";
import { cardanoTestnetCoinConfig, createMockContext } from "./fixtures/config";
import { makeGetAccountShape } from "./synchronisation";
import { ACCOUNT_KEYS } from "./test/fixtures";
import type { CardanoAccount } from "./types";

const signerContext = (() => {
  throw new Error("the signer is not expected: the xpub is provided");
}) as unknown as SignerContext<CardanoSigner>;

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
    "resynchronises from the first block with %s",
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
