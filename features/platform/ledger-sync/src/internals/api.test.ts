/**
 * @jest-environment jsdom
 */
import { act, waitFor } from "@testing-library/react";
import { setupListeners } from "@reduxjs/toolkit/query";
import {
  KeyRingMemberRemovedError,
  classifyKeyRingError,
  commitKeyRingMemberKey,
  resetKeyRingState,
  selectKeyRingSession,
} from "@features/platform-key-ring";
import type { KeyRingClient } from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import {
  deferred,
  member,
  fakeStream,
  mockEnvironmentKeyRingClient,
  newTreeUpdate,
} from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useDestroyLedgerSync } from "../hooks/useDestroyLedgerSync";
import { useLedgerSyncMembers } from "../hooks/useLedgerSyncMembers";
import { useLedgerSyncPairingHost } from "../hooks/useLedgerSyncPairingHost";
import { useRestoreKeyRing } from "../hooks/useRestoreKeyRing";
import type { LedgerSyncCloudSyncPort } from "../types";
import { ledgerSyncApi, membersArgOf, statusArgOf } from "./api";

afterEach(() => jest.useRealTimers());

function destroyArg(
  client: KeyRingClient,
  cloudSync: LedgerSyncCloudSyncPort = { destroy: jest.fn().mockResolvedValue(undefined) },
) {
  return {
    client,
    cloudSync,
  };
}

function restoreArg(client: KeyRingClient) {
  return { client, retry: true };
}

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
        ? store.dispatch(ledgerSyncApi.endpoints.restoreKeyRing.initiate(restoreArg(client)))
        : store.dispatch(
            ledgerSyncApi.endpoints.getKeyRingServiceStatus.initiate(statusArgOf(client)),
          );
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

  it.each([
    ["getKeyRingServiceStatus", "serviceStatus", { name: "trustchain-backend", version: "1.0.0" }],
    ["restoreKeyRing", "restore", newTreeUpdate("restored-root")],
  ] as const)(
    "should wait for the network before retrying %s, and fail only when it is up",
    async (endpoint, method, answer) => {
      jest.useFakeTimers();
      const flaky = jest
        .fn()
        .mockRejectedValueOnce(new Error("backend down"))
        .mockResolvedValue(answer);
      const client = fakeKeyRingClient({ [method]: flaky });
      const store = renderStore();

      const request =
        endpoint === "restoreKeyRing"
          ? store.dispatch(ledgerSyncApi.endpoints.restoreKeyRing.initiate(restoreArg(client)))
          : store.dispatch(
              ledgerSyncApi.endpoints.getKeyRingServiceStatus.initiate(statusArgOf(client)),
            );
      let isSettled = false;
      void request.then(() => {
        isSettled = true;
      });
      await jest.advanceTimersByTimeAsync(0);
      expect(flaky).toHaveBeenCalledTimes(1);
      store.dispatch(ledgerSyncApi.internalActions.onOffline());
      await jest.advanceTimersByTimeAsync(60_000);

      expect(flaky).toHaveBeenCalledTimes(1);
      expect(isSettled).toBe(false);
      store.dispatch(ledgerSyncApi.internalActions.onOnline());
      await jest.advanceTimersByTimeAsync(1_000);
      const result = await request;

      expect(flaky).toHaveBeenCalledTimes(2);
      expect(result.error).toBeUndefined();
      expect(result.data).toEqual(answer);
    },
  );

  it("should not call the client again when the request is aborted while it waits to retry", async () => {
    jest.useFakeTimers();
    const restore = jest.fn().mockRejectedValue(new Error("backend down"));
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();

    const request = store.dispatch(
      ledgerSyncApi.endpoints.restoreKeyRing.initiate(restoreArg(client)),
    );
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
      ledgerSyncApi.endpoints.listLedgerSyncMembers.initiate(membersArgOf(client, streamRef)),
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

    const request = store.dispatch(
      ledgerSyncApi.endpoints.restoreKeyRing.initiate(restoreArg(client)),
    );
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

describe("ledgerSyncApi aborted requests", () => {
  it.each([
    ["restoreKeyRing", "restore"],
    ["destroyLedgerSync", "destroy"],
  ] as const)(
    "should not call the client for %s aborted while the network is up",
    async (endpoint, method) => {
      const call = jest
        .fn()
        .mockResolvedValue(endpoint === "restoreKeyRing" ? newTreeUpdate() : {});
      const client = fakeKeyRingClient({ getStream: () => fakeStream(), [method]: call });
      const store = renderStore();
      const cloudSync = { destroy: jest.fn().mockResolvedValue(undefined) };

      const request =
        endpoint === "restoreKeyRing"
          ? store.dispatch(ledgerSyncApi.endpoints.restoreKeyRing.initiate(restoreArg(client)))
          : store.dispatch(
              ledgerSyncApi.endpoints.destroyLedgerSync.initiate(destroyArg(client, cloudSync)),
            );
      request.abort();
      const result = await request;

      expect(result.error).toBeDefined();
      expect(call).not.toHaveBeenCalled();
      expect(cloudSync.destroy).not.toHaveBeenCalled();
    },
  );
});

describe("ledgerSyncApi offline requests", () => {
  const dispatchers = {
    restoreKeyRing: (store: ReturnType<typeof renderStore>, client: KeyRingClient) =>
      store.dispatch(ledgerSyncApi.endpoints.restoreKeyRing.initiate(restoreArg(client))),
    destroyLedgerSync: (store: ReturnType<typeof renderStore>, client: KeyRingClient) =>
      store.dispatch(ledgerSyncApi.endpoints.destroyLedgerSync.initiate(destroyArg(client))),
    listLedgerSyncMembers: (store: ReturnType<typeof renderStore>, client: KeyRingClient) =>
      store.dispatch(
        ledgerSyncApi.endpoints.listLedgerSyncMembers.initiate(
          membersArgOf(client, fakeStream().ref),
        ),
      ),
  };

  it("should delete nothing of a key ring that was replaced while the network was down", async () => {
    jest.useFakeTimers();
    const destroy = jest.fn().mockResolvedValue({ treeDestroyed: true });
    const cloudSync = { destroy: jest.fn().mockResolvedValue(undefined) };
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), destroy });
    const store = renderStore();
    store.dispatch(ledgerSyncApi.internalActions.onOffline());
    const request = store.dispatch(
      ledgerSyncApi.endpoints.destroyLedgerSync.initiate(destroyArg(client, cloudSync)),
    );
    await jest.advanceTimersByTimeAsync(1_000);
    store.dispatch(resetKeyRingState());
    store.dispatch(commitKeyRingMemberKey(await mockEnvironmentKeyRingClient().createMemberKey()));
    store.dispatch(ledgerSyncApi.internalActions.onOnline());
    await jest.advanceTimersByTimeAsync(1_000);
    const result = await request;

    expect(result.data).toEqual({ type: "superseded" });
    expect(cloudSync.destroy).not.toHaveBeenCalled();
    expect(destroy).not.toHaveBeenCalled();
  });

  it("should not restore a key ring that was replaced while the network was down", async () => {
    jest.useFakeTimers();
    const restore = jest.fn().mockResolvedValue(newTreeUpdate());
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();
    store.dispatch(ledgerSyncApi.internalActions.onOffline());

    const request = dispatchers.restoreKeyRing(store, client);
    await jest.advanceTimersByTimeAsync(1_000);
    store.dispatch(resetKeyRingState());
    store.dispatch(commitKeyRingMemberKey(await mockEnvironmentKeyRingClient().createMemberKey()));
    store.dispatch(ledgerSyncApi.internalActions.onOnline());
    await jest.advanceTimersByTimeAsync(1_000);
    const result = await request;

    expect(result.error).toBeDefined();
    expect(restore).not.toHaveBeenCalled();
  });

  it("should restore the key ring that asked, when it is still the current one", async () => {
    jest.useFakeTimers();
    const restore = jest.fn().mockResolvedValue(newTreeUpdate());
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();
    const startSession = selectKeyRingSession(store.getState());
    store.dispatch(ledgerSyncApi.internalActions.onOffline());

    const request = dispatchers.restoreKeyRing(store, client);
    await jest.advanceTimersByTimeAsync(1_000);
    store.dispatch(ledgerSyncApi.internalActions.onOnline());
    await jest.advanceTimersByTimeAsync(1_000);
    await request;

    expect(restore).toHaveBeenCalledWith(startSession);
  });

  describe.each([
    ["member-key", false],
    ["session", true],
  ])("with the %s binding of a pairing", (_binding, keepsSession) => {
    async function pairWhileOffline(replace: boolean) {
      jest.useFakeTimers();
      const accept = jest.fn().mockResolvedValue(null);
      const client = fakeKeyRingClient({ acceptMembershipRequest: accept });
      const store = renderStore();
      const startSession = selectKeyRingSession(store.getState());
      store.dispatch(ledgerSyncApi.internalActions.onOffline());

      const request = store.dispatch(
        ledgerSyncApi.endpoints.acceptLedgerSyncMembershipRequest.initiate({
          client,
          getStartSession: () => (keepsSession ? startSession : undefined),
          getPairingOptions: () => ({
            memberName: "Desktop",
            onDisplayQRCode: jest.fn(),
            onDisplayDigits: jest.fn(),
          }),
        }),
      );
      await jest.advanceTimersByTimeAsync(1_000);
      if (replace) {
        store.dispatch(resetKeyRingState());
        store.dispatch(
          commitKeyRingMemberKey(await mockEnvironmentKeyRingClient().createMemberKey()),
        );
      }
      store.dispatch(ledgerSyncApi.internalActions.onOnline());
      await jest.advanceTimersByTimeAsync(1_000);
      return { result: await request, accept, startSession };
    }

    it("should not start a handshake for a key ring replaced while the network was down", async () => {
      const { result, accept } = await pairWhileOffline(true);

      expect(result.error).toBeDefined();
      expect(accept).not.toHaveBeenCalled();
    });

    it("should start the handshake of the key ring that asked when it is still the current one", async () => {
      const { result, accept, startSession } = await pairWhileOffline(false);

      expect(result.error).toBeUndefined();
      expect(accept).toHaveBeenCalledWith(startSession, expect.anything());
    });
  });

  it("should list the members as the member the key ring has when the network is back, for the same stream", async () => {
    jest.useFakeTimers();
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const store = renderStore();
    store.dispatch(ledgerSyncApi.internalActions.onOffline());

    const request = dispatchers.listLedgerSyncMembers(store, client);
    await jest.advanceTimersByTimeAsync(1_000);
    store.dispatch(resetKeyRingState());
    store.dispatch(commitKeyRingMemberKey(await mockEnvironmentKeyRingClient().createMemberKey()));
    const latestSession = selectKeyRingSession(store.getState());
    store.dispatch(ledgerSyncApi.internalActions.onOnline());
    await jest.advanceTimersByTimeAsync(1_000);
    const result = await request;

    expect(result.data).toEqual([member("member-1")]);
    expect(listMembers).toHaveBeenCalledTimes(1);
    expect(listMembers).toHaveBeenCalledWith(latestSession);
  });

  it("should not list the members of a stream that changed while the network was down", async () => {
    jest.useFakeTimers();
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    let stream = fakeStream();
    const client = fakeKeyRingClient({ getStream: () => stream, listMembers });
    const store = renderStore();
    store.dispatch(ledgerSyncApi.internalActions.onOffline());

    const request = dispatchers.listLedgerSyncMembers(store, client);
    await jest.advanceTimersByTimeAsync(1_000);
    stream = fakeStream("other-root");
    store.dispatch(ledgerSyncApi.internalActions.onOnline());
    await jest.advanceTimersByTimeAsync(1_000);
    const result = await request;

    expect(result.data).toBeUndefined();
    expect(result.error).toBeDefined();
    expect(listMembers).not.toHaveBeenCalled();
  });

  it("should stop waiting for the network, past the cache lifetime, when the members request is aborted", async () => {
    jest.useFakeTimers();
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const store = renderStore();
    store.dispatch(ledgerSyncApi.internalActions.onOffline());

    const request = dispatchers.listLedgerSyncMembers(store, client);
    await jest.advanceTimersByTimeAsync(5 * 60_000);
    request.abort();
    store.dispatch(ledgerSyncApi.internalActions.onOnline());
    await jest.advanceTimersByTimeAsync(1_000);
    const result = await request;

    expect(result.error).toBeDefined();
    expect(listMembers).not.toHaveBeenCalled();
  });
});

describe("ledgerSyncApi members of a replaced membership", () => {
  it("should ask again as the current member when the failure is the one of a member that is gone", async () => {
    const stale = deferred<ReturnType<typeof member>[]>();
    const listMembers = jest
      .fn()
      .mockReturnValueOnce(stale.promise)
      .mockResolvedValue([member("current")]);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const store = renderStore();
    const startSession = selectKeyRingSession(store.getState());
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();

    const request = store.dispatch(
      ledgerSyncApi.endpoints.listLedgerSyncMembers.initiate(
        membersArgOf(client, fakeStream().ref),
      ),
    );
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(1));
    store.dispatch(resetKeyRingState());
    store.dispatch(commitKeyRingMemberKey(newMemberKey));
    stale.reject(new KeyRingMemberRemovedError());
    const result = await request;

    expect(result.data).toEqual([member("current")]);
    expect(listMembers).toHaveBeenCalledTimes(2);
    expect(listMembers).toHaveBeenLastCalledWith(selectKeyRingSession(store.getState()));
    expect(listMembers).not.toHaveBeenLastCalledWith(startSession);
  });
});

async function lateOutcome(
  settleStale: (stale: ReturnType<typeof deferred<never>>) => void,
  { replaceMember }: Readonly<{ replaceMember: boolean }>,
) {
  const stale = deferred<never>();
  const listMembers = jest.fn().mockReturnValueOnce(stale.promise);
  let stream = fakeStream();
  const client = fakeKeyRingClient({ getStream: () => stream, listMembers });
  const store = renderStore();
  const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();

  const request = store.dispatch(
    ledgerSyncApi.endpoints.listLedgerSyncMembers.initiate(membersArgOf(client, fakeStream().ref)),
  );
  await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(1));
  if (replaceMember) {
    store.dispatch(resetKeyRingState());
    store.dispatch(commitKeyRingMemberKey(newMemberKey));
  }
  stream = fakeStream("other-root");
  settleStale(stale);
  return { result: await request, listMembers };
}

describe("ledgerSyncApi members of another stream", () => {
  it.each([
    ["a replaced member", true],
    ["the same member", false],
  ])("should not report the members of another stream, with %s", async (_name, replaceMember) => {
    const { result, listMembers } = await lateOutcome(
      stale => stale.resolve([member("old-member")] as never),
      { replaceMember },
    );

    expect(result.data).toBeUndefined();
    expect(result.error).toBeDefined();
    expect(listMembers).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a replaced member", true],
    ["the same member", false],
  ])("should not report the failure of another stream, with %s", async (_name, replaceMember) => {
    const { result, listMembers } = await lateOutcome(
      stale => stale.reject(new KeyRingMemberRemovedError()),
      { replaceMember },
    );

    expect(result.data).toBeUndefined();
    expect(classifyKeyRingError(result.error)).not.toBe("member-removed");
    expect(listMembers).toHaveBeenCalledTimes(1);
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
      acceptMembershipRequest: jest.fn().mockResolvedValue(newTreeUpdate("paired-root")),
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
          onDropped: jest.fn(),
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
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
    // A key tree a pairing resolves is in its fulfilled action, but the state keeps no handle once
    // the key ring slice stored it.
    expect(JSON.stringify(state).toLowerCase()).not.toContain('"kind":"keyring');
    for (const forbidden of ['"kind":"keyringsession', '"kind":"keyringstream']) {
      expect(serialized).not.toContain(forbidden);
    }
  });

  it("should not reach the start session of a pairing from the stored state or actions", async () => {
    const client = fakeKeyRingClient({
      getStream: () => fakeStream(),
      acceptMembershipRequest: jest.fn().mockResolvedValue(null),
    });
    const apiActions: unknown[] = [];
    const { result, store } = renderLedgerSyncHook(
      () =>
        useLedgerSyncPairingHost({
          client,
          memberName: "Instance",
          startBinding: "session",
          notifyPaired: "before-members-refresh",
          getActivatedEventProperties: () => ({ flow: "Ledger Sync" }),
          onDisplayDigits: jest.fn(),
          onPaired: jest.fn(),
          onDigitsCleared: jest.fn(),
          onFailure: jest.fn(),
          onDropped: jest.fn(),
        }),
      { apiActions },
    );
    const { memberCredentials, trustchain } = store.getState().trustchain;
    const secrets = [memberCredentials?.privatekey, trustchain?.walletSyncEncryptionKey];

    await act(async () => {
      result.current.start();
    });

    // The pending and the settled action of the request both carry the argument.
    const getters = apiActions.flatMap(startSessionGetterOf);
    expect(getters.length).toBeGreaterThan(0);
    // Searched value by value, not through JSON, which skips what it cannot write.
    const stored = reachableValues({ state: store.getState().ledgerSyncApi, apiActions });
    for (const secret of secrets) expect(stored.has(secret)).toBe(false);
    for (const getStartSession of getters) {
      const startSession = getStartSession();
      expect(startSession).toBeDefined();
      expect(stored.has(startSession)).toBe(false);
      const sessionObjects = [...reachableValues(startSession)].filter(
        value => typeof value === "object" && value !== null,
      );
      for (const sessionObject of sessionObjects) expect(stored.has(sessionObject)).toBe(false);
    }
  });

  it("should not reach the session of a restore or of a backup deletion from the stored state or actions", async () => {
    const restore = jest.fn().mockResolvedValue(newTreeUpdate("restored-root"));
    const destroy = jest.fn().mockResolvedValue({ treeDestroyed: true });
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), restore, destroy });
    const cloudSync = { destroy: jest.fn().mockResolvedValue(undefined) };
    const apiActions: unknown[] = [];
    const { result, store } = renderLedgerSyncHook(
      () => ({
        restore: useRestoreKeyRing(client),
        destroy: useDestroyLedgerSync({ client, cloudSync }),
      }),
      { apiActions },
    );
    const { memberCredentials, trustchain } = store.getState().trustchain;
    const secrets = [memberCredentials?.privatekey, trustchain?.walletSyncEncryptionKey];

    await act(async () => {
      await result.current.restore.refetch();
    });
    await act(async () => {
      await result.current.destroy.destroy();
    });

    const argsOf = (endpoint: string) =>
      apiActions.flatMap(action => {
        const meta = (action as { meta?: { arg?: Record<string, unknown> } }).meta;
        return meta?.arg?.endpointName === endpoint ? [meta.arg.originalArgs] : [];
      }) as Array<Record<string, unknown>>;
    const restoreArgs = argsOf("restoreKeyRing");
    const destroyArgs = argsOf("destroyLedgerSync");
    expect(restoreArgs.length).toBeGreaterThan(0);
    expect(destroyArgs.length).toBeGreaterThan(0);
    // No getter that leads to a session, as only the pairing host has.
    for (const arg of restoreArgs) {
      expect(Object.keys(arg).sort()).toEqual(["client", "retry"]);
    }
    for (const arg of destroyArgs) {
      expect(Object.keys(arg).sort()).toEqual(["client", "cloudSync"]);
    }
    const stored = reachableValues({ state: store.getState().ledgerSyncApi, apiActions });
    for (const secret of secrets) expect(stored.has(secret)).toBe(false);
    const sessions = [restore.mock.calls[0][0], destroy.mock.calls[0][0]];
    for (const session of sessions) {
      expect(session).toBeDefined();
      expect(stored.has(session)).toBe(false);
      const sessionObjects = [...reachableValues(session)].filter(
        value => typeof value === "object" && value !== null,
      );
      for (const sessionObject of sessionObjects) expect(stored.has(sessionObject)).toBe(false);
    }
  });
});

/** The `getStartSession` getter that an action of the pairing mutation carries, if it does. */
function startSessionGetterOf(action: unknown): Array<() => unknown> {
  const getter = (action as { meta?: { arg?: { originalArgs?: { getStartSession?: unknown } } } })
    ?.meta?.arg?.originalArgs?.getStartSession;
  return typeof getter === "function" ? [getter as () => unknown] : [];
}

/**
 * Every value reachable through the own properties of `root`, hidden and symbol ones included,
 * and the entries of maps and sets. A function is a value and not searched: its closure is out of reach.
 */
function reachableValues(root: unknown): Set<unknown> {
  const seen = new Set<unknown>();
  const pending: unknown[] = [root];
  while (pending.length > 0) {
    const value = pending.pop();
    if (seen.has(value)) continue;
    seen.add(value);
    if (typeof value !== "object" || value === null) continue;
    if (value instanceof Map) pending.push(...value.keys(), ...value.values());
    else if (value instanceof Set) pending.push(...value);
    else pending.push(...Reflect.ownKeys(value).map(key => Reflect.get(value, key)));
  }
  return seen;
}
