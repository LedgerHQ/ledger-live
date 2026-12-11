/**
 * @jest-environment jsdom
 */
import { act, waitFor } from "@testing-library/react";
import { setupListeners } from "@reduxjs/toolkit/query";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { member, fakeStream } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useDestroyLedgerSync } from "../hooks/useDestroyLedgerSync";
import { useLedgerSyncMembers } from "../hooks/useLedgerSyncMembers";
import { useLedgerSyncPairingHost } from "../hooks/useLedgerSyncPairingHost";
import { useRestoreKeyRing } from "../hooks/useRestoreKeyRing";
import { ledgerSyncApi } from "./api";

afterEach(() => jest.useRealTimers());

function renderStore() {
  return renderLedgerSyncHook(() => undefined).store;
}

describe("ledgerSyncApi retries", () => {
  it.each([
    ["getKeyRingServiceStatus", "serviceStatus"],
    ["restoreKeyRing", "restore"],
  ] as const)("should retry %s after 1, 2 and 4 seconds, then fail", async (endpoint, method) => {
    jest.useFakeTimers();
    const failing = jest.fn().mockRejectedValue(new Error("backend down"));
    const client = fakeKeyRingClient({ [method]: failing });
    const store = renderStore();

    const request =
      endpoint === "restoreKeyRing"
        ? store.dispatch(ledgerSyncApi.endpoints.restoreKeyRing.initiate({ client }))
        : store.dispatch(ledgerSyncApi.endpoints.getKeyRingServiceStatus.initiate(client));
    const calls = async (afterMs: number) => {
      await jest.advanceTimersByTimeAsync(afterMs);
      return failing.mock.calls.length;
    };

    expect(await calls(0)).toBe(1);
    expect(await calls(999)).toBe(1);
    expect(await calls(1)).toBe(2);
    expect(await calls(1_999)).toBe(2);
    expect(await calls(1)).toBe(3);
    expect(await calls(3_999)).toBe(3);
    expect(await calls(1)).toBe(4);
    expect((await request).error).toBeDefined();
    expect(await calls(60_000)).toBe(4);
  });

  it("should not call the client again when the request is aborted while it waits to retry", async () => {
    jest.useFakeTimers();
    const restore = jest.fn().mockRejectedValue(new Error("backend down"));
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();

    const request = store.dispatch(ledgerSyncApi.endpoints.restoreKeyRing.initiate({ client }));
    await jest.advanceTimersByTimeAsync(0);
    expect(restore).toHaveBeenCalledTimes(1);
    request.abort();
    await jest.advanceTimersByTimeAsync(60_000);

    expect((await request).error).toBeDefined();
    expect(restore).toHaveBeenCalledTimes(1);
  });

  it("should not retry the members list", async () => {
    jest.useFakeTimers();
    const listMembers = jest.fn().mockRejectedValue(new Error("backend down"));
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const store = renderStore();
    const streamRef = fakeStream().ref;

    await store.dispatch(
      ledgerSyncApi.endpoints.listLedgerSyncMembers.initiate({ client, streamRef }),
    );
    await jest.advanceTimersByTimeAsync(60_000);

    expect(listMembers).toHaveBeenCalledTimes(1);
  });

  it("should stop waiting for the network when the request is aborted", async () => {
    const restore = jest.fn();
    const client = fakeKeyRingClient({ restore });
    const { store } = renderLedgerSyncHook(() => undefined);
    const unsubscribe = setupListeners(store.dispatch);
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });

    const request = store.dispatch(ledgerSyncApi.endpoints.restoreKeyRing.initiate({ client }));
    request.abort();
    const result = await request;
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await new Promise(resolve => setTimeout(resolve, 300));

    expect(result.error).toBeDefined();
    expect(restore).not.toHaveBeenCalled();
    unsubscribe();
  });
});

describe("ledgerSyncApi cache", () => {
  it("should hold no key and no instance name in any argument or cache entry", async () => {
    const memberName = "SECRET-HOSTNAME-4242";
    const client = fakeKeyRingClient({
      getStream: () => fakeStream(),
      listMembers: jest.fn().mockResolvedValue([member("member-1")]),
      restore: jest.fn().mockRejectedValue(new Error("restore refused")),
      destroy: jest.fn().mockResolvedValue({ treeDestroyed: true }),
      acceptMembershipRequest: jest.fn().mockResolvedValue(null),
    });
    const cloudSync = { destroy: jest.fn().mockResolvedValue(undefined) };
    const apiActions: unknown[] = [];
    const { result, store } = renderLedgerSyncHook(
      () => ({
        members: useLedgerSyncMembers({ client, onError: jest.fn() }),
        restore: useRestoreKeyRing(client),
        destroy: useDestroyLedgerSync({ client, cloudSync }),
        host: useLedgerSyncPairingHost({
          client,
          memberName,
          startBinding: "session",
          notifyPaired: "before-members-refresh",
          getActivatedEventProperties: () => ({ flow: "Ledger Sync" }),
          onDisplayDigits: jest.fn(),
          onPaired: jest.fn(),
          onDigitsCleared: jest.fn(),
          onFailure: jest.fn(),
        }),
      }),
      { apiActions },
    );
    const { memberCredentials, trustchain } = store.getState().trustchain;
    const secrets = [memberCredentials?.privatekey, trustchain?.walletSyncEncryptionKey];
    expect(secrets.every(secret => typeof secret === "string" && secret.length > 0)).toBe(true);

    await waitFor(() => expect(result.current.members.data).toBeDefined());
    jest.useFakeTimers();
    act(() => {
      void result.current.restore.refetch();
    });
    act(() => {
      result.current.host.start();
    });
    await act(() => jest.advanceTimersByTimeAsync(10_000));
    jest.useRealTimers();
    await act(async () => {
      await result.current.destroy.destroy();
    });

    const state = store.getState().ledgerSyncApi;
    const requests = apiActions.filter(
      action => typeof action === "object" && action !== null && "meta" in action,
    );
    expect(requests.length).toBeGreaterThan(4);
    const serialized = JSON.stringify({ state, apiActions }).toLowerCase();
    for (const forbidden of [
      ...secrets.map(secret => String(secret).toLowerCase()),
      "privatekey",
      "walletsyncencryptionkey",
      memberName.toLowerCase(),
      '"kind":"keyring',
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
  });
});
