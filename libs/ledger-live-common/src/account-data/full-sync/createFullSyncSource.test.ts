import type { Account } from "@ledgerhq/types-live";
import { DEFAULT_ACCOUNT_DATA_MAX_AGE } from "@domain/api-account-data";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import BigNumber from "bignumber.js";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { genAccount } from "../../mock/account";
import { createFixtureTokenAccount } from "../../mock/fixtures/cryptoCurrencies";
import { fromLegacyAccount } from "../../account/accountDescriptor";
import { createFullSyncSource } from "./createFullSyncSource";
import { FullSyncAccountNotFoundError } from "./errors";
import type { LateOperationsEvent } from "./lateOperations";
import type { SyncLegacyAccountOptions } from "./syncLegacyAccount";

const syncLegacyAccount = jest.fn(
  async (_account: Account, _options: SyncLegacyAccountOptions, _maxAge?: number) => {},
);
const syncDetached = jest.fn(async (..._args: unknown[]): Promise<Account> => account);
jest.mock("./syncDetached", () => ({
  syncDetached: (...args: unknown[]) => syncDetached(...args),
}));

jest.mock("./syncLegacyAccount", () => ({
  syncLegacyAccount: (account: Account, options: SyncLegacyAccountOptions, maxAge?: number) =>
    syncLegacyAccount(account, options, maxAge),
}));

const account = genAccount("full-sync", { currency: getCryptoCurrencyById("ethereum") });
const descriptor = fromLegacyAccount(account);
const target = { accountUUID: computeAccountUUID(descriptor), descriptor };
const prepareCurrency = async () => undefined;
const updateAccountWithUpdater = jest.fn();

const source = (...found: (Account | undefined)[]) => {
  const findAccount = jest.fn();
  found.forEach(legacy => findAccount.mockReturnValueOnce(legacy));
  return createFullSyncSource({
    findAccount: accountUUID => (accountUUID === target.accountUUID ? findAccount() : undefined),
    prepareCurrency,
    updateAccountWithUpdater,
    blacklistedTokenIds: () => ["blacklisted"],
  });
};

beforeEach(() => jest.clearAllMocks());

describe("createFullSyncSource", () => {
  it("syncs the legacy account behind the target into the store unless fresh, then answers the stored one", async () => {
    const synced = { ...account, blockHeight: account.blockHeight + 1 };
    await expect(source(account, synced).sync(target)).resolves.toBe(synced);
    expect(syncLegacyAccount).toHaveBeenCalledWith(
      account,
      { prepareCurrency, updateAccountWithUpdater, blacklistedTokenIds: ["blacklisted"] },
      DEFAULT_ACCOUNT_DATA_MAX_AGE,
    );
  });

  it("tracks the late operations a read-initiated sync found", async () => {
    const trackAnalytics = jest.fn();
    const findAccount = jest.fn(() => account);
    await createFullSyncSource({
      findAccount,
      prepareCurrency,
      updateAccountWithUpdater,
      trackAnalytics,
    }).sync(target);
    const event: LateOperationsEvent = {
      currencyName: "Ethereum",
      derivationMode: "",
      lateOperationsCount: 1,
      lateTokenOperationsCount: 0,
      olderThanHistoryCount: 0,
      minMissedBySeconds: 60,
      maxMissedBySeconds: 60,
      secondsSincePreviousSync: 120,
      baseline: "stored",
      operationTypes: ["IN"],
    };

    syncLegacyAccount.mock.calls[0][1].onLateOperations?.(event);

    expect(trackAnalytics).toHaveBeenCalledWith("SyncLateOperations", {
      ...event,
      reason: "account-data",
    });
  });

  it("reads the balances of the synced account, native coin first, then its tokens", async () => {
    const synced = {
      ...account,
      balance: new BigNumber(1000),
      spendableBalance: new BigNumber(400),
      subAccounts: [createFixtureTokenAccount("01")],
    };
    await expect(
      source(account, account, synced).read?.balance?.(target, undefined),
    ).resolves.toEqual([
      { assetId: "ethereum", balance: "1000", spendableBalance: "400" },
      {
        assetId: "ethereum/erc20/usd_tether__erc20_",
        balance: "51281813126095913",
        spendableBalance: "51281813126095913",
      },
    ]);
    expect(syncLegacyAccount).toHaveBeenCalledTimes(1);
  });

  it("reads the operations of the synced account in one page", async () => {
    const synced = { ...account, pendingOperations: [], subAccounts: [] };
    const page = await source(account, synced).read?.operations?.(target, undefined);
    expect(page?.nextCursor).toBeUndefined();
    expect(page?.operations).toHaveLength(synced.operations.length);
    expect(syncLegacyAccount).toHaveBeenCalledTimes(1);
  });

  it("reads the balance history of the synced account for the requested range", async () => {
    const synced = { ...account, subAccounts: [createFixtureTokenAccount("01")] };
    const history = await source(account, synced).read?.balanceHistory?.(target, {
      range: "week",
    });
    expect(history?.range).toBe("week");
    expect(history?.series.map(({ assetId }) => assetId)).toEqual([
      "ethereum",
      "ethereum/erc20/usd_tether__erc20_",
    ]);
    expect(syncLegacyAccount).toHaveBeenCalledTimes(1);
  });

  it("reads where the synced account receives", async () => {
    const synced = { ...account, freshAddress: "0x0000000000000000000000000000000000000002" };
    await expect(source(account, synced).read?.receive?.(target, undefined)).resolves.toMatchObject(
      { address: "0x0000000000000000000000000000000000000002" },
    );
    expect(syncLegacyAccount).toHaveBeenCalledTimes(1);
  });

  it("reads the existence of the synced account", async () => {
    const synced = { ...account, used: false, operationsCount: 0, balance: new BigNumber(0) };
    await expect(
      source(account, account, { ...synced, subAccounts: [] }).read?.accountExistence?.(
        target,
        undefined,
      ),
    ).resolves.toEqual({ used: false });
    expect(syncLegacyAccount).toHaveBeenCalledTimes(1);
    expect(syncDetached).not.toHaveBeenCalled();
  });

  it("answers no gate for an account of a family without a gate rule, without syncing it", async () => {
    await expect(source(account, account).read?.accountGate?.(target, undefined)).resolves.toEqual({
      gate: null,
    });
    expect(syncLegacyAccount).not.toHaveBeenCalled();
  });

  it("answers the native coin of the account without syncing it", async () => {
    const assetId = CryptoOrTokenCurrencyIdSchema.parse("ethereum");
    await expect(source(account, account).read?.assetGate?.(target, { assetId })).resolves.toEqual({
      assetId,
      gate: null,
    });
    expect(syncLegacyAccount).not.toHaveBeenCalled();
  });

  it("applies the asset filter of the query to the operations", async () => {
    const synced = { ...account, pendingOperations: [], subAccounts: [] };
    const filterAsset = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd_tether__erc20_");
    const page = await source(account, synced).read?.operations?.(target, { filterAsset });
    expect(page?.operations).toEqual([]);
  });

  it("fails when no legacy account backs the account", async () => {
    await expect(source(undefined).sync(target)).rejects.toThrow(FullSyncAccountNotFoundError);
    expect(syncLegacyAccount).not.toHaveBeenCalled();
  });

  it("fails when the account left the store during its sync", async () => {
    await expect(source(account, undefined).sync(target)).rejects.toThrow(
      FullSyncAccountNotFoundError,
    );
  });

  it("reads the balance of an account the store does not hold from a sync kept out of the store", async () => {
    syncDetached.mockResolvedValueOnce({ ...account, balance: new BigNumber(7) });
    const signal = new AbortController().signal;
    await expect(
      source(undefined).read?.balance?.({ ...target, signal }, undefined),
    ).resolves.toEqual([expect.objectContaining({ assetId: "ethereum", balance: "7" })]);
    expect(syncDetached).toHaveBeenCalledWith(
      descriptor,
      { prepareCurrency, blacklistedTokenIds: ["blacklisted"] },
      signal,
    );
    expect(syncLegacyAccount).not.toHaveBeenCalled();
  });

  it("reads the existence of an account the store does not hold from a sync kept out of the store", async () => {
    syncDetached.mockResolvedValueOnce({ ...account, used: true });
    const signal = new AbortController().signal;
    await expect(
      source(undefined).read?.accountExistence?.({ ...target, signal }, undefined),
    ).resolves.toEqual({ used: true });
    expect(syncDetached).toHaveBeenCalledWith(
      descriptor,
      { prepareCurrency, blacklistedTokenIds: ["blacklisted"] },
      signal,
    );
    expect(syncLegacyAccount).not.toHaveBeenCalled();
  });
});
