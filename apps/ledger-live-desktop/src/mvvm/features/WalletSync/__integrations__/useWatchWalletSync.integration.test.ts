import { EMPTY } from "rxjs";
import { getEnv, setEnv } from "@shared/env";
import { makeCipher } from "@shared/cloud-sync";
import { v1CloudSyncKey } from "@features/platform-wallet-sync/legacy";
import { getSdk } from "@ledgerhq/ledger-key-ring-protocol";
import type { MemberCredentials, Trustchain } from "@ledgerhq/ledger-key-ring-protocol/types";
import { AccountIdSchema, accountsSlice, legacyAccountsSynced } from "@domain/entity-account";
import { exportRemoteAccounts } from "@domain/entity-account/cloud-sync";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { HttpResponse, http, server } from "tests/server";
import { connectAccounts } from "~/config/account-data-setup";
import { renderHook, waitFor, withFlagOverrides } from "tests/testSetup";
import { useWatchWalletSync } from "../hooks/useWatchWalletSync";
import type { Account } from "@ledgerhq/types-live";

const originalMockEnv = getEnv("MOCK");
const cloudSyncApiBaseUrl = getEnv("CLOUD_SYNC_API_PROD");

const trustchain: Trustchain = {
  rootId: "mock-root-id-cursor-regression",
  applicationPath: "m/0'/16'/0'",
  walletSyncEncryptionKey: "1".padStart(64, "0"),
};

const memberCredentials: MemberCredentials = {
  pubkey: "mock-pub-key-cursor-regression",
  privatekey: "mock-private-key-cursor-regression",
};

const accountA = genAccount("cursor-regression-account-a");
const accountB = genAccount("cursor-regression-account-b");
const accountC = genAccount("cursor-regression-account-c");

type EndpointResult = Response;
type EndpointParams = [{ request: Request }];

const endpoints = {
  pull: jest.fn<EndpointResult, EndpointParams>(),
  push: jest.fn<EndpointResult, EndpointParams>(),
};

describe("useWatchWalletSync PROD cursor synchronization", () => {
  beforeEach(() => {
    setEnv("MOCK", "cursor-regression");
    endpoints.pull.mockReset();
    endpoints.push.mockReset();
    server.use(
      http.get(`${cloudSyncApiBaseUrl}/atomic/v1/live`, endpoints.pull),
      http.post(`${cloudSyncApiBaseUrl}/atomic/v1/live`, endpoints.push),
    );
  });

  afterEach(() => {
    setEnv("MOCK", originalMockEnv);
  });

  it("should apply PROD data when its cursor is newer than the local cursor", async () => {
    /**
     * GIVEN
     * - Local wallet: accounts [A, B].
     * - Cached distant state: version 7, accounts [A, B].
     * - PROD backend: version 10, accounts [A].
     *
     * WHEN the Wallet Sync loop runs.
     *
     * THEN PROD is pulled and account B is removed locally.
     */
    endpoints.pull.mockReturnValue(
      HttpResponse.json({
        status: "out-of-sync",
        version: 10,
        payload: await encrypt(trustchain, {
          accounts: descriptorsFor([accountA]),
        }),
        date: "2026-09-17T00:00:00.000Z",
      }),
    );
    endpoints.push.mockReturnValue(HttpResponse.json({ status: "updated" }));

    const { result, store } = renderWalletSync({
      localAccounts: [accountA, accountB],
      cachedDistantAccounts: [accountA, accountB],
      cursorVersion: 7,
    });

    await waitFor(() => {
      expect(store.getState().wallet.walletSync.walletSyncState.version).toBe(10);
    });
    expect(result.current.visualPending).toBe(false);
    expect(endpoints.pull).toHaveBeenCalledTimes(1);
    expectPullVersion("7");
    expect(endpoints.push).not.toHaveBeenCalled();
    expect(result.current.walletSyncError).toBeNull();
    expect(store.getState().accounts.map(account => account.id)).toEqual([accountA.id]);
    expect(store.getState().wallet.walletSync.walletSyncState.data).toEqual({
      accounts: descriptorsFor([accountA]),
    });
  });

  it("should keep an account another instance added as a remote-only entry", async () => {
    endpoints.pull.mockReturnValue(
      HttpResponse.json({
        status: "out-of-sync",
        version: 10,
        payload: await encrypt(trustchain, { accounts: descriptorsFor([accountA, accountC]) }),
        date: "2026-09-17T00:00:00.000Z",
      }),
    );
    endpoints.push.mockReturnValue(HttpResponse.json({ status: "updated" }));

    const { store } = renderWalletSync({
      localAccounts: [accountA],
      cachedDistantAccounts: [accountA],
      cursorVersion: 7,
    });

    await waitFor(() => {
      expect(store.getState().wallet.walletSync.walletSyncState.version).toBe(10);
    });
    expect(store.getState().accountEntries.ids).toEqual([
      entryOf(accountA).accountUUID,
      entryOf(accountC).accountUUID,
    ]);
    expect(endpoints.push).not.toHaveBeenCalled();
  });

  it("should keep local data when the PROD cursor is older than the local cursor", async () => {
    /**
     * GIVEN
     * - Local wallet: accounts [A, B].
     * - Cached distant state: version 10, accounts [A, B].
     * - PROD backend: version 7, accounts [A].
     *
     * WHEN the Wallet Sync loop runs.
     *
     * THEN PROD reports that the cursor is up to date and local data remains unchanged.
     */
    endpoints.pull.mockReturnValue(HttpResponse.json({ status: "up-to-date" }));
    endpoints.push.mockReturnValue(HttpResponse.json({ status: "updated" }));

    const { result, store } = renderWalletSync({
      localAccounts: [accountA, accountB],
      cachedDistantAccounts: [accountA, accountB],
      cursorVersion: 10,
    });

    await waitFor(() => {
      expect(result.current.visualPending).toBe(false);
      expect(endpoints.pull).toHaveBeenCalledTimes(1);
    });

    expect(endpoints.push).not.toHaveBeenCalled();
    expectPullVersion("10");
    expect(result.current.walletSyncError).toBeNull();
    expect(store.getState().accounts.map(account => account.id)).toEqual([
      accountA.id,
      accountB.id,
    ]);
    expect(store.getState().wallet.walletSync.walletSyncState).toEqual({
      data: { accounts: descriptorsFor([accountA, accountB]) },
      version: 10,
    });
  });

  it("should overwrite PROD from local data when both cursors have the same version", async () => {
    /**
     * GIVEN
     * - Local wallet: accounts [A].
     * - Cached distant state: version 7, accounts [A, B].
     * - PROD backend: version 7, accounts [A, C].
     *
     * WHEN the Wallet Sync loop runs.
     *
     * THEN PROD reports that the cursor is up to date and is overwritten with accounts [A].
     */
    endpoints.pull.mockReturnValue(HttpResponse.json({ status: "up-to-date" }));
    endpoints.push.mockReturnValue(HttpResponse.json({ status: "updated" }));

    const { result, store } = renderWalletSync({
      localAccounts: [accountA],
      cachedDistantAccounts: [accountA, accountB],
      cursorVersion: 7,
    });

    await waitFor(() => {
      expect(endpoints.push).toHaveBeenCalledTimes(1);
      expect(store.getState().wallet.walletSync.walletSyncState.version).toBe(8);
    });

    expect(result.current.visualPending).toBe(false);
    expect(endpoints.pull).toHaveBeenCalledTimes(1);
    expectPullVersion("7");
    expect(result.current.walletSyncError).toBeNull();
    expect(new URL(endpoints.push.mock.calls[0][0].request.url).searchParams.get("version")).toBe(
      "8",
    );
    const { payload } = (await endpoints.push.mock.calls[0][0].request.json()) as {
      payload: string;
    };
    expect(await decrypt(trustchain, payload)).toMatchObject({
      accounts: descriptorsFor([accountA]),
    });
  });

  it("should reset the local cursor when PROD has no data", async () => {
    /**
     * GIVEN
     * - Local wallet: accounts [A, B].
     * - Cached distant state: version 7, accounts [A, B].
     * - PROD backend: no data.
     *
     * WHEN the Wallet Sync loop runs.
     *
     * THEN the cached distant state is cleared and local accounts remain unchanged.
     */
    endpoints.pull.mockReturnValue(HttpResponse.json({ status: "no-data" }));
    endpoints.push.mockReturnValue(HttpResponse.json({ status: "updated" }));

    const { result, store } = renderWalletSync({
      localAccounts: [accountA, accountB],
      cachedDistantAccounts: [accountA, accountB],
      cursorVersion: 7,
    });

    await waitFor(() => {
      expect(result.current.visualPending).toBe(false);
      expect(store.getState().wallet.walletSync.walletSyncState).toEqual({
        data: null,
        version: 0,
      });
    });

    expect(endpoints.pull).toHaveBeenCalledTimes(1);
    expectPullVersion("7");
    expect(endpoints.push).not.toHaveBeenCalled();
    expect(result.current.walletSyncError).toBeNull();
    expect(store.getState().accounts.map(account => account.id)).toEqual([
      accountA.id,
      accountB.id,
    ]);
  });

  it("should push local data when PROD and the local cursor have no data", async () => {
    /**
     * GIVEN
     * - Local wallet: accounts [A, B].
     * - Cached distant state: version 0, no data.
     * - PROD backend: no data.
     *
     * WHEN the Wallet Sync loop runs.
     *
     * THEN local accounts are pushed to PROD as version 1.
     */
    endpoints.pull.mockReturnValue(HttpResponse.json({ status: "no-data" }));
    endpoints.push.mockReturnValue(HttpResponse.json({ status: "updated" }));

    const { result, store } = renderWalletSync({
      localAccounts: [accountA, accountB],
      cachedDistantAccounts: null,
      cursorVersion: 0,
    });

    await waitFor(() => {
      expect(result.current.visualPending).toBe(false);
      expect(endpoints.push).toHaveBeenCalledTimes(1);
      expect(store.getState().wallet.walletSync.walletSyncState.version).toBe(1);
    });

    expect(endpoints.pull).toHaveBeenCalledTimes(1);
    expectPullVersion("0");
    expect(result.current.walletSyncError).toBeNull();
    expect(new URL(endpoints.push.mock.calls[0][0].request.url).searchParams.get("version")).toBe(
      "1",
    );
    const { payload } = (await endpoints.push.mock.calls[0][0].request.json()) as {
      payload: string;
    };
    expect(await decrypt(trustchain, payload)).toMatchObject({
      accounts: descriptorsFor([accountA, accountB]),
    });
  });
});

function renderWalletSync({
  localAccounts,
  cachedDistantAccounts,
  cursorVersion,
}: {
  localAccounts: Account[];
  cachedDistantAccounts: Account[] | null;
  cursorVersion: number;
}) {
  const rendered = renderHook(() => useWatchWalletSync(), {
    initialState: {
      ...withFlagOverrides({
        lldWalletSync: {
          enabled: true,
          params: {
            environment: "PROD",
            watchConfig: {
              notificationsEnabled: false,
              initialTimeout: 1,
              pollingInterval: 60_000,
            },
          },
        },
      }),
      accounts: localAccounts,
      accountEntries: accountEntriesOf(localAccounts),
      trustchain: { trustchain, memberCredentials },
      wallet: {
        walletSync: {
          walletSyncState: {
            data:
              cachedDistantAccounts === null
                ? null
                : { accounts: descriptorsFor(cachedDistantAccounts) },
            version: cursorVersion,
          },
        },
      },
    },
  });
  connectAccounts(rendered.store);
  return rendered;
}

function expectPullVersion(version: string) {
  expect(new URL(endpoints.pull.mock.calls[0][0].request.url).searchParams.get("version")).toBe(
    version,
  );
}

function entryOf(account: Account) {
  const descriptor = fromLegacyAccount(account);
  return { accountUUID: computeAccountUUID(descriptor), descriptor };
}

function descriptorsFor(accounts: Account[]) {
  return { descriptors: exportRemoteAccounts(accounts.map(entryOf)) };
}

function accountEntriesOf(accounts: Account[]) {
  const entries = accounts.map(account => ({
    ...entryOf(account),
    legacyId: AccountIdSchema.parse(account.id),
  }));
  return accountsSlice.reducer(undefined, legacyAccountsSynced(entries));
}

function trustchainSdk() {
  return getSdk(
    true,
    { applicationId: 16, name: "Cursor regression", apiBaseUrl: "foo" },
    () => () => EMPTY,
  );
}

function encrypt(targetTrustchain: Trustchain, payload: unknown): Promise<string> {
  return makeCipher(v1CloudSyncKey(trustchainSdk(), targetTrustchain)).encrypt(payload);
}

function decrypt(targetTrustchain: Trustchain, payload: string): Promise<unknown> {
  return makeCipher(v1CloudSyncKey(trustchainSdk(), targetTrustchain)).decrypt(payload);
}
