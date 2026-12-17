/**
 * @jest-environment jsdom
 */
import { act, waitFor } from "@testing-library/react";
import { setupListeners } from "@reduxjs/toolkit/query";
import keyRingReducer, {
  selectIsKeyRingMember,
  selectKeyRingTreeId,
  type KeyRingState,
} from "@domain/entity-key-ring";
import {
  commitKeyRingMemberKey,
  commitKeyRingTree,
  resetKeyRingState,
  selectKeyRingSession,
  type KeyRingSession,
  type KeyRingStream,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { LedgerSyncDestroyPartialError } from "../errors";
import type { LedgerSyncDestroyOptions, LedgerSyncDestroyOutcome } from "../types";
import { listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import {
  deferred,
  fakeStream,
  mockEnvironmentKeyRingClient,
  newTreeUpdate,
} from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useDestroyLedgerSync } from "./useDestroyLedgerSync";

const RESET = "trustchain/keyRingReset";
const WALLET_SYNC_CLEARED = "walletSync/walletSyncUpdate";

function renderDestroy(
  options: Partial<LedgerSyncDestroyOptions> = {},
  stream: KeyRingStream | null = fakeStream(),
  trustchain?: KeyRingState,
) {
  const sequence: string[] = [];
  listenToAnalytics(sequence);
  const leaveTree = jest.fn(async (_session: KeyRingSession) => {
    sequence.push("client.destroy");
    return { treeDestroyed: true };
  });
  const client = fakeKeyRingClient({ getStream: () => stream, destroy: leaveTree });
  const cloudSync = {
    destroy: jest.fn(async () => {
      sequence.push("cloudSync.destroy");
    }),
  };
  const rendered = renderLedgerSyncHook(
    () => useDestroyLedgerSync({ client, cloudSync, ...options }),
    { sequence, trustchain },
  );
  sequence.length = 0;
  return { ...rendered, client, leaveTree, cloudSync, sequence };
}

afterEach(stopAnalytics);

function renderTwo(cloudSyncDestroy: () => Promise<void>) {
  const client = fakeKeyRingClient({
    getStream: () => fakeStream(),
    destroy: jest.fn().mockResolvedValue({ treeDestroyed: true }),
  });
  const cloudSync = { destroy: jest.fn(cloudSyncDestroy) };
  const first = { onBeforeReset: jest.fn(), onAfterReset: jest.fn(), onError: jest.fn() };
  const second = { onBeforeReset: jest.fn(), onAfterReset: jest.fn(), onError: jest.fn() };
  const rendered = renderLedgerSyncHook(() => ({
    first: useDestroyLedgerSync({ client, cloudSync, ...first }),
    second: useDestroyLedgerSync({ client, cloudSync, ...second }),
  }));
  return { ...rendered, cloudSync, first, second };
}

describe("useDestroyLedgerSync", () => {
  it("should delete the Cloud Sync data, then leave the key tree, then reset", async () => {
    const { result, client, cloudSync, sequence, store } = renderDestroy();
    const session = selectKeyRingSession(store.getState());

    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      outcome = await result.current.destroy();
    });

    expect(outcome).toEqual({ type: "destroyed", treeDestroyed: true });
    expect(cloudSync.destroy).toHaveBeenCalledWith(
      expect.objectContaining({ ref: fakeStream().ref }),
      { shouldSaveDeletion: expect.any(Function) },
    );
    expect(client.destroy).toHaveBeenCalledWith(session);
    expect(sequence).toEqual([
      "cloudSync.destroy",
      "client.destroy",
      RESET,
      "track",
      WALLET_SYNC_CLEARED,
    ]);
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
    expect(store.getState().walletSync.walletSyncState).toEqual({ data: null, version: 0 });
  });

  it("should run the desktop callback before the reset", async () => {
    const sequenceRef: { current: string[] } = { current: [] };
    const onBeforeReset = jest.fn(() => {
      sequenceRef.current.push("onBeforeReset");
    });
    const { result, sequence } = renderDestroy({ onBeforeReset });
    sequenceRef.current = sequence;

    await act(() => result.current.destroy());

    expect(sequence.slice(2)).toEqual(["onBeforeReset", RESET, "track", WALLET_SYNC_CLEARED]);
  });

  it("should run the mobile callback after the wallet sync state is cleared", async () => {
    const sequenceRef: { current: string[] } = { current: [] };
    const onAfterReset = jest.fn(() => {
      sequenceRef.current.push("onAfterReset");
    });
    const { result, sequence } = renderDestroy({ onAfterReset });
    sequenceRef.current = sequence;

    await act(() => result.current.destroy());

    expect(sequence.slice(2)).toEqual([RESET, "track", WALLET_SYNC_CLEARED, "onAfterReset"]);
  });

  it("should report a local reset when the instance has no key tree stream", async () => {
    const { result, client, cloudSync, sequence } = renderDestroy({}, null);

    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      outcome = await result.current.destroy();
    });

    expect(outcome).toEqual({ type: "local-reset" });
    expect(cloudSync.destroy).not.toHaveBeenCalled();
    expect(client.destroy).not.toHaveBeenCalled();
    expect(sequence).toEqual([RESET, "track", WALLET_SYNC_CLEARED]);
  });

  it("should reject, keep the key ring and call onError when the deletion fails", async () => {
    const onError = jest.fn();
    const onBeforeReset = jest.fn();
    const failure = new Error("Cloud Sync down");
    const { result, cloudSync, sequence, store } = renderDestroy({ onError, onBeforeReset });
    cloudSync.destroy.mockRejectedValueOnce(failure);

    await act(() => expect(result.current.destroy()).rejects.toBe(failure));

    await waitFor(() => expect(result.current.error).toBe(failure));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onBeforeReset).not.toHaveBeenCalled();
    expect(sequence).not.toContain(RESET);
    expect(selectIsKeyRingMember(store.getState())).toBe(true);
  });

  it("should not reset a key ring that was joined again while the backup was deleted", async () => {
    const deletion = deferred<void>();
    const onBeforeReset = jest.fn();
    const onAfterReset = jest.fn();
    const { result, cloudSync, sequence, store } = renderDestroy({ onBeforeReset, onAfterReset });
    cloudSync.destroy.mockReturnValueOnce(deletion.promise);
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();

    let destroyed: Promise<LedgerSyncDestroyOutcome> = Promise.resolve({ type: "local-reset" });
    act(() => {
      destroyed = result.current.destroy();
    });
    await waitFor(() => expect(cloudSync.destroy).toHaveBeenCalledTimes(1));
    act(() => {
      store.dispatch(resetKeyRingState());
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
      store.dispatch(commitKeyRingTree(newTreeUpdate("joined-again-root")));
    });
    sequence.length = 0;
    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      deletion.resolve();
      outcome = await destroyed;
    });

    expect(outcome).toEqual({ type: "superseded", backupDeleted: true });
    expect(cloudSync.destroy).toHaveBeenCalledWith(expect.anything(), {
      shouldSaveDeletion: expect.any(Function),
    });
    expect(onBeforeReset).not.toHaveBeenCalled();
    expect(onAfterReset).not.toHaveBeenCalled();
    expect(sequence).not.toContain(RESET);
    expect(sequence).not.toContain("track");
    expect(selectKeyRingTreeId(store.getState())).toBe("joined-again-root");
    expect(selectIsKeyRingMember(store.getState())).toBe(true);
  });

  it("should report that the backup is out of reach when this instance has no member key", async () => {
    const onBeforeReset = jest.fn();
    const onError = jest.fn();
    const withoutMemberKey = keyRingReducer(undefined, { type: "init" });
    const { result, leaveTree, cloudSync, sequence } = renderDestroy(
      { onBeforeReset, onError },
      fakeStream(),
      withoutMemberKey,
    );

    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      outcome = await result.current.destroy();
    });

    expect(outcome).toEqual({ type: "unavailable", reason: "no-member-key" });
    expect(cloudSync.destroy).not.toHaveBeenCalled();
    expect(leaveTree).not.toHaveBeenCalled();
    expect(onBeforeReset).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(sequence).toEqual([]);
  });

  it("should report the tree as kept when this was not its last member", async () => {
    const { result, leaveTree } = renderDestroy();
    leaveTree.mockResolvedValueOnce({ treeDestroyed: false });

    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      outcome = await result.current.destroy();
    });

    expect(outcome).toEqual({ type: "destroyed", treeDestroyed: false });
  });

  it("should keep the key ring, then delete the Cloud Sync data again on a retry before leaving", async () => {
    const onError = jest.fn();
    const failure = new Error("leaving the tree failed");
    const { result, leaveTree, cloudSync, store } = renderDestroy({ onError });
    leaveTree.mockRejectedValueOnce(failure);

    let partial: unknown;
    await act(async () => {
      partial = await result.current.destroy().catch((error: unknown) => error);
    });

    expect(partial).toBeInstanceOf(LedgerSyncDestroyPartialError);
    expect(partial).toMatchObject({ cloudSyncDeleted: true, cause: failure });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(selectIsKeyRingMember(store.getState())).toBe(true);

    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      outcome = await result.current.destroy();
    });

    expect(outcome).toEqual({ type: "destroyed", treeDestroyed: true });
    expect(cloudSync.destroy).toHaveBeenCalledTimes(2);
    expect(leaveTree).toHaveBeenCalledTimes(2);
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
  });

  it("should delete the Cloud Sync data again once a failed deletion left it untouched", async () => {
    const { result, leaveTree, cloudSync } = renderDestroy();
    cloudSync.destroy.mockRejectedValueOnce(new Error("Cloud Sync down"));

    await act(() => expect(result.current.destroy()).rejects.toThrow("Cloud Sync down"));
    await act(() => result.current.destroy());

    expect(cloudSync.destroy).toHaveBeenCalledTimes(2);
    expect(leaveTree).toHaveBeenCalledTimes(1);
  });

  it("should not save the empty document of a deletion a newer key ring replaced", async () => {
    const deletion = deferred<void>();
    const { result, cloudSync, store } = renderDestroy();
    cloudSync.destroy.mockReturnValueOnce(deletion.promise);
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();

    let destroyed: Promise<LedgerSyncDestroyOutcome> = Promise.resolve({ type: "local-reset" });
    act(() => {
      destroyed = result.current.destroy();
    });
    await waitFor(() => expect(cloudSync.destroy).toHaveBeenCalledTimes(1));
    const [, options] = cloudSync.destroy.mock.calls[0] as unknown as [
      unknown,
      { shouldSaveDeletion: () => boolean },
    ];
    expect(options.shouldSaveDeletion()).toBe(true);
    act(() => {
      store.dispatch(resetKeyRingState());
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
      store.dispatch(commitKeyRingTree(newTreeUpdate("joined-again-root")));
    });
    expect(options.shouldSaveDeletion()).toBe(false);
    await act(async () => {
      deletion.resolve();
      await destroyed;
    });
  });

  it("should share one deletion between two requests of the same key ring", async () => {
    const deletion = deferred<void>();
    const { result, leaveTree, cloudSync } = renderDestroy();
    cloudSync.destroy.mockReturnValueOnce(deletion.promise);

    let first: Promise<LedgerSyncDestroyOutcome> = Promise.resolve({ type: "local-reset" });
    let second: Promise<LedgerSyncDestroyOutcome> = Promise.resolve({ type: "local-reset" });
    act(() => {
      first = result.current.destroy();
      second = result.current.destroy();
    });
    await act(async () => {
      deletion.resolve();
      await Promise.all([first, second]);
    });

    await expect(first).resolves.toEqual({ type: "destroyed", treeDestroyed: true });
    await expect(second).resolves.toEqual({ type: "destroyed", treeDestroyed: true });
    expect(cloudSync.destroy).toHaveBeenCalledTimes(1);
    expect(leaveTree).toHaveBeenCalledTimes(1);
  });

  it.each(["onBeforeReset", "onAfterReset"] as const)(
    "should finish the reset, then throw, when %s throws",
    async name => {
      const failure = new Error(`${name} failed`);
      const onError = jest.fn();
      const { result, sequence, store } = renderDestroy({
        onError,
        [name]: () => {
          throw failure;
        },
      });

      await act(() => expect(result.current.destroy()).rejects.toBe(failure));

      expect(sequence).toEqual([
        "cloudSync.destroy",
        "client.destroy",
        RESET,
        "track",
        WALLET_SYNC_CLEARED,
      ]);
      expect(selectIsKeyRingMember(store.getState())).toBe(false);
      expect(onError).not.toHaveBeenCalled();
    },
  );

  it("should show no error for a failure that arrives after the key ring was joined again", async () => {
    const deletion = deferred<void>();
    const onError = jest.fn();
    const { result, cloudSync, store } = renderDestroy({ onError });
    cloudSync.destroy.mockReturnValueOnce(deletion.promise);
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();
    let destroyed: Promise<LedgerSyncDestroyOutcome> = Promise.resolve({ type: "local-reset" });
    act(() => {
      destroyed = result.current.destroy();
    });
    await waitFor(() => expect(cloudSync.destroy).toHaveBeenCalledTimes(1));
    act(() => {
      store.dispatch(resetKeyRingState());
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
      store.dispatch(commitKeyRingTree(newTreeUpdate("joined-again-root")));
    });

    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      deletion.reject(new Error("Cloud Sync down"));
      outcome = await destroyed;
    });

    expect(outcome).toEqual({ type: "superseded", backupDeleted: false });
    expect(onError).not.toHaveBeenCalled();
    expect(result.current.error).toBeNull();
  });

  it("should report the deletion as pending while it runs", async () => {
    const deletion = deferred<void>();
    const { result, cloudSync } = renderDestroy();
    cloudSync.destroy.mockReturnValueOnce(deletion.promise);

    let destroyed: Promise<LedgerSyncDestroyOutcome> = Promise.resolve({ type: "local-reset" });
    act(() => {
      destroyed = result.current.destroy();
    });
    await waitFor(() => expect(result.current.isPending).toBe(true));

    await act(async () => {
      deletion.resolve();
      await destroyed;
    });
    expect(result.current.isPending).toBe(false);
  });

  it("should wait for the network to delete the backup", async () => {
    const { result, client, cloudSync, store } = renderDestroy();
    const unsubscribe = setupListeners(store.dispatch);
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });

    let destroyed: Promise<LedgerSyncDestroyOutcome> = Promise.resolve({ type: "local-reset" });
    act(() => {
      destroyed = result.current.destroy();
    });
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(cloudSync.destroy).not.toHaveBeenCalled();
    expect(result.current.isPending).toBe(true);

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await act(() => destroyed);
    expect(client.destroy).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  describe("with two hooks of one store, the second joining the deletion of the first", () => {
    it("should run the callbacks of both and show the request on both", async () => {
      const deletion = deferred<void>();
      const { result, cloudSync, first, second } = renderTwo(() => deletion.promise);
      let outcomes: Promise<LedgerSyncDestroyOutcome[]> = Promise.resolve([]);
      act(() => {
        const a = result.current.first.destroy();
        const b = result.current.second.destroy();
        outcomes = Promise.all([a, b]);
      });
      await waitFor(() => expect(result.current.second.isPending).toBe(true));
      expect(result.current.first.isPending).toBe(true);

      await act(async () => {
        deletion.resolve();
        await outcomes;
      });

      await expect(outcomes).resolves.toEqual([
        { type: "destroyed", treeDestroyed: true },
        { type: "destroyed", treeDestroyed: true },
      ]);
      expect(cloudSync.destroy).toHaveBeenCalledTimes(1);
      for (const callbacks of [first, second]) {
        expect(callbacks.onBeforeReset).toHaveBeenCalledTimes(1);
        expect(callbacks.onAfterReset).toHaveBeenCalledTimes(1);
        expect(callbacks.onError).not.toHaveBeenCalled();
      }
      expect(result.current.second.isPending).toBe(false);
    });

    it("should call the onError of both and show the error on both when the deletion fails", async () => {
      const failure = new Error("Cloud Sync down");
      const deletion = deferred<void>();
      const { result, first, second } = renderTwo(() => deletion.promise);
      let settled: Promise<unknown[]> = Promise.resolve([]);
      act(() => {
        settled = Promise.allSettled([
          result.current.first.destroy(),
          result.current.second.destroy(),
        ]);
      });

      await act(async () => {
        deletion.reject(failure);
        await settled;
      });

      await expect(settled).resolves.toEqual([
        { status: "rejected", reason: failure },
        { status: "rejected", reason: failure },
      ]);
      expect(first.onError).toHaveBeenCalledTimes(1);
      expect(second.onError).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(result.current.second.error).toBe(failure));
      expect(result.current.first.error).toBe(failure);
    });
  });

  it("should keep the request state of a newer deletion when a superseded one fails", async () => {
    const older = deferred<void>();
    const newer = deferred<void>();
    const { result, cloudSync, store } = renderDestroy();
    cloudSync.destroy.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();
    let first: Promise<LedgerSyncDestroyOutcome> = Promise.resolve({ type: "local-reset" });
    act(() => {
      first = result.current.destroy();
    });
    await waitFor(() => expect(cloudSync.destroy).toHaveBeenCalledTimes(1));
    act(() => {
      store.dispatch(resetKeyRingState());
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
      store.dispatch(commitKeyRingTree(newTreeUpdate("joined-again-root")));
    });
    let second: Promise<unknown> = Promise.resolve();
    act(() => {
      second = result.current.destroy().catch((error: unknown) => error);
    });
    await waitFor(() => expect(cloudSync.destroy).toHaveBeenCalledTimes(2));

    await act(async () => {
      older.reject(new Error("older failed"));
      await first;
    });

    await expect(first).resolves.toEqual({ type: "superseded", backupDeleted: false });
    expect(result.current.isPending).toBe(true);
    const failure = new Error("newer failed");
    await act(async () => {
      newer.reject(failure);
      await second;
    });
    await waitFor(() => expect(result.current.error).toBe(failure));
    expect(result.current.isPending).toBe(false);
  });

  it("should notify every joined caller and keep the deletion failure when one onError throws", async () => {
    const deletion = deferred<void>();
    const { result, first, second } = renderTwo(() => deletion.promise);
    first.onError.mockImplementation(() => {
      throw new Error("first onError failed");
    });
    const failure = new Error("Cloud Sync down");
    let settled: Promise<unknown[]> = Promise.resolve([]);
    act(() => {
      settled = Promise.allSettled([
        result.current.first.destroy(),
        result.current.second.destroy(),
      ]);
    });

    await act(async () => {
      deletion.reject(failure);
      await settled;
    });

    await expect(settled).resolves.toEqual([
      { status: "rejected", reason: failure },
      { status: "rejected", reason: failure },
    ]);
    expect(second.onError).toHaveBeenCalledTimes(1);
  });
});
