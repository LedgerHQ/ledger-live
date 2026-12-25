/**
 * @jest-environment jsdom
 */
import { act, waitFor } from "@testing-library/react";
import { selectIsKeyRingMember, selectKeyRingTreeId } from "@domain/entity-key-ring";
import {
  KeyRingMemberRemovedError,
  KeyRingOutdatedError,
  commitKeyRingMemberKey,
  commitKeyRingTree,
  resetKeyRingState,
  selectKeyRingSession,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { deferred, mockEnvironmentKeyRingClient, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { createRestoreContext, restoreForRefresh, runSharedRestore } from "./restore";

const retried = { retry: true } as const;

function renderStore() {
  return renderLedgerSyncHook(() => null).store;
}

describe("runSharedRestore", () => {
  it("should restore the key tree and store it", async () => {
    const restore = jest.fn().mockResolvedValue(newTreeUpdate("restored-root"));
    const store = renderStore();

    const outcome = await runSharedRestore(
      createRestoreContext(store, store.dispatch),
      fakeKeyRingClient({ restore }),
      retried,
    );

    expect(outcome).toEqual({ type: "restored" });
    expect(restore).toHaveBeenCalledTimes(1);
    expect(selectKeyRingTreeId(store.getState())).toBe("restored-root");
  });

  it("should share the restore in flight between the contexts of one store", async () => {
    const tree = deferred<ReturnType<typeof newTreeUpdate>>();
    const restore = jest.fn(() => tree.promise);
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();

    const first = runSharedRestore(createRestoreContext(store, store.dispatch), client, retried);
    const second = runSharedRestore(createRestoreContext(store, store.dispatch), client, retried);
    await act(async () => {
      tree.resolve(newTreeUpdate("restored-root"));
      await first;
    });

    expect(second).toBe(first);
    await expect(second).resolves.toEqual({ type: "restored" });
    expect(restore).toHaveBeenCalledTimes(1);
  });

  it("should restore again once the restore in flight settled", async () => {
    const restore = jest.fn().mockResolvedValue(newTreeUpdate("restored-root"));
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();
    const context = createRestoreContext(store, store.dispatch);

    await runSharedRestore(context, client, retried);
    await runSharedRestore(context, client, retried);

    expect(restore).toHaveBeenCalledTimes(2);
  });

  it("should not share a restore between two clients, for a client rebuilt while one is pending", async () => {
    const oldTree = deferred<ReturnType<typeof newTreeUpdate>>();
    const oldRestore = jest.fn(() => oldTree.promise);
    const newRestore = jest.fn().mockResolvedValue(newTreeUpdate("new-backend-root"));
    const store = renderStore();
    const context = createRestoreContext(store, store.dispatch);

    const first = runSharedRestore(context, fakeKeyRingClient({ restore: oldRestore }), retried);
    const second = runSharedRestore(context, fakeKeyRingClient({ restore: newRestore }), retried);
    await expect(second).resolves.toEqual({ type: "restored" });
    await act(async () => {
      oldTree.resolve(newTreeUpdate("old-backend-root"));
      await expect(first).resolves.toEqual({ type: "dropped" });
    });

    expect(newRestore).toHaveBeenCalledTimes(1);
    expect(second).not.toBe(first);
    expect(selectKeyRingTreeId(store.getState())).toBe("new-backend-root");
  });

  it("should not share a restore between two members of one store", async () => {
    const oldTree = deferred<ReturnType<typeof newTreeUpdate>>();
    const restore = jest
      .fn()
      .mockReturnValueOnce(oldTree.promise)
      .mockResolvedValue(newTreeUpdate("new-member-root"));
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();
    const context = createRestoreContext(store, store.dispatch);
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();

    const first = runSharedRestore(context, client, retried);
    await waitFor(() => expect(restore).toHaveBeenCalledTimes(1));
    act(() => {
      store.dispatch(resetKeyRingState());
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
    });
    const second = runSharedRestore(context, client, retried);
    await expect(second).resolves.toEqual({ type: "restored" });
    await act(async () => {
      oldTree.resolve(newTreeUpdate("old-member-root"));
      await first;
    });

    expect(restore).toHaveBeenCalledTimes(2);
    expect(selectKeyRingTreeId(store.getState())).toBe("new-member-root");
  });

  it("should not share a restore between two stores", async () => {
    const tree = deferred<ReturnType<typeof newTreeUpdate>>();
    const restore = jest.fn(() => tree.promise);
    const client = fakeKeyRingClient({ restore });
    const firstStore = renderStore();
    const secondStore = renderStore();

    const first = runSharedRestore(
      createRestoreContext(firstStore, firstStore.dispatch),
      client,
      retried,
    );
    const second = runSharedRestore(
      createRestoreContext(secondStore, secondStore.dispatch),
      client,
      retried,
    );
    await act(async () => {
      tree.resolve(newTreeUpdate("restored-root"));
      await Promise.all([first, second]);
    });

    expect(second).not.toBe(first);
    expect(restore).toHaveBeenCalledTimes(2);
  });

  it("should drop a key tree that arrives after the key ring was reset", async () => {
    const tree = deferred<ReturnType<typeof newTreeUpdate>>();
    const store = renderStore();
    const pending = runSharedRestore(
      createRestoreContext(store, store.dispatch),
      fakeKeyRingClient({ restore: () => tree.promise }),
      retried,
    );

    act(() => {
      store.dispatch(resetKeyRingState());
    });
    await act(async () => {
      tree.resolve(newTreeUpdate("restored-root"));
      await pending;
    });

    await expect(pending).resolves.toEqual({ type: "dropped" });
    expect(selectKeyRingTreeId(store.getState())).not.toBe("restored-root");
  });

  describe("when the app replaced the client while the restore is held", () => {
    function holdRestoreOfReplacedClient() {
      const held = deferred<ReturnType<typeof newTreeUpdate>>();
      const restore = jest.fn(() => held.promise);
      const store = renderStore();
      let isReplaced = false;
      const pending = runSharedRestore(
        createRestoreContext(store, store.dispatch),
        fakeKeyRingClient({ restore }),
        { retry: false, isClientReplaced: () => isReplaced },
      );
      isReplaced = true;
      return { held, store, pending };
    }

    it("should drop the key tree of the old backend", async () => {
      const { held, store, pending } = holdRestoreOfReplacedClient();
      const before = selectKeyRingTreeId(store.getState());

      await act(async () => {
        held.resolve(newTreeUpdate("old-backend-root"));
        await pending;
      });

      await expect(pending).resolves.toEqual({ type: "dropped" });
      expect(selectKeyRingTreeId(store.getState())).toBe(before);
    });

    it("should drop the failure of the old backend", async () => {
      const { held, pending } = holdRestoreOfReplacedClient();

      await act(async () => {
        held.reject(new KeyRingMemberRemovedError("removed"));
        await pending;
      });

      await expect(pending).resolves.toEqual({ type: "dropped" });
    });

    it("should drop the key tree when only a caller that joined saw the client replaced", async () => {
      const held = deferred<ReturnType<typeof newTreeUpdate>>();
      const client = fakeKeyRingClient({ restore: () => held.promise });
      const store = renderStore();
      const before = selectKeyRingTreeId(store.getState());
      let isReplacedForJoiner = false;
      const started = runSharedRestore(createRestoreContext(store, store.dispatch), client, {
        retry: false,
        isClientReplaced: () => false,
      });
      const joined = runSharedRestore(createRestoreContext(store, store.dispatch), client, {
        retry: false,
        isClientReplaced: () => isReplacedForJoiner,
      });
      isReplacedForJoiner = true;

      await act(async () => {
        held.resolve(newTreeUpdate("old-backend-root"));
        await started;
      });

      expect(joined).toBe(started);
      await expect(joined).resolves.toEqual({ type: "dropped" });
      expect(selectKeyRingTreeId(store.getState())).toBe(before);
    });
  });

  it("should resolve a failure as failed, then restore again", async () => {
    const error = new Error("offline backend");
    const restore = jest.fn().mockRejectedValue(error);
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();
    const context = createRestoreContext(store, store.dispatch);
    jest.useFakeTimers();

    const failed = runSharedRestore(context, client, retried);
    await act(() => jest.advanceTimersByTimeAsync(7_000));
    jest.useRealTimers();

    await expect(failed).resolves.toEqual({ type: "failed", error });
    expect(restore).toHaveBeenCalledTimes(4);
    restore.mockResolvedValue(newTreeUpdate("restored-root"));
    await expect(runSharedRestore(context, client, retried)).resolves.toEqual({ type: "restored" });
  });

  describe.each([
    ["a rotation by a member removal", "rotated-root"],
    ["a pairing", "paired-root"],
    ["an activation", "activated-root"],
  ])("when %s stores another key tree while the restore is held", (_, otherRoot) => {
    it("should drop the key tree that arrives after it", async () => {
      const held = deferred<ReturnType<typeof newTreeUpdate>>();
      const restore = jest.fn(() => held.promise);
      const store = renderStore();
      const pending = runSharedRestore(
        createRestoreContext(store, store.dispatch),
        fakeKeyRingClient({ restore }),
        retried,
      );

      await waitFor(() => expect(restore).toHaveBeenCalledTimes(1));
      act(() => {
        store.dispatch(commitKeyRingTree(newTreeUpdate(otherRoot)));
      });
      await act(async () => {
        held.resolve(newTreeUpdate("restored-root"));
        await pending;
      });

      await expect(pending).resolves.toEqual({ type: "dropped" });
      expect(selectKeyRingTreeId(store.getState())).toBe(otherRoot);
    });

    it("should drop the failure that arrives after it, as no failure of the key ring", async () => {
      const held = deferred<ReturnType<typeof newTreeUpdate>>();
      const restore = jest.fn(() => held.promise);
      const store = renderStore();
      const pending = runSharedRestore(
        createRestoreContext(store, store.dispatch),
        fakeKeyRingClient({ restore }),
        { retry: false },
      );

      await waitFor(() => expect(restore).toHaveBeenCalledTimes(1));
      act(() => {
        store.dispatch(commitKeyRingTree(newTreeUpdate(otherRoot)));
      });
      await act(async () => {
        held.reject(new KeyRingMemberRemovedError("removed"));
        await pending;
      });

      await expect(pending).resolves.toEqual({ type: "dropped" });
    });
  });

  it("should drop the failure that arrives after a reset", async () => {
    const held = deferred<ReturnType<typeof newTreeUpdate>>();
    const restore = jest.fn(() => held.promise);
    const store = renderStore();
    const pending = runSharedRestore(
      createRestoreContext(store, store.dispatch),
      fakeKeyRingClient({ restore }),
      { retry: false },
    );

    await waitFor(() => expect(restore).toHaveBeenCalledTimes(1));
    act(() => {
      store.dispatch(resetKeyRingState());
    });
    await act(async () => {
      held.reject(new KeyRingOutdatedError("outdated"));
      await pending;
    });

    await expect(pending).resolves.toEqual({ type: "dropped" });
  });

  it("should drop the failure of a restore that a newer one superseded", async () => {
    const oldHeld = deferred<ReturnType<typeof newTreeUpdate>>();
    const store = renderStore();
    const context = createRestoreContext(store, store.dispatch);
    const first = runSharedRestore(context, fakeKeyRingClient({ restore: () => oldHeld.promise }), {
      retry: false,
    });
    const second = runSharedRestore(
      context,
      fakeKeyRingClient({
        restore: jest.fn().mockResolvedValue(newTreeUpdate("new-backend-root")),
      }),
      { retry: false },
    );
    await second;

    await act(async () => {
      oldHeld.reject(new Error("old backend down"));
      await first;
    });

    await expect(first).resolves.toEqual({ type: "dropped" });
    expect(selectKeyRingTreeId(store.getState())).toBe("new-backend-root");
  });

  it("should not share a restore between a retried and an unretried origin", async () => {
    const held = deferred<ReturnType<typeof newTreeUpdate>>();
    const restore = jest.fn(() => held.promise);
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();
    const context = createRestoreContext(store, store.dispatch);

    const retriedRestore = runSharedRestore(context, client, { retry: true });
    const onceRestore = runSharedRestore(context, client, { retry: false });
    await act(async () => {
      held.resolve(newTreeUpdate("restored-root"));
      await Promise.all([retriedRestore, onceRestore]);
    });

    expect(onceRestore).not.toBe(retriedRestore);
    expect(restore).toHaveBeenCalledTimes(2);
  });

  it("should share a restore between two origins that agree on the retry", async () => {
    const held = deferred<ReturnType<typeof newTreeUpdate>>();
    const restore = jest.fn(() => held.promise);
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();
    const context = createRestoreContext(store, store.dispatch);

    const first = runSharedRestore(context, client, { retry: false });
    const second = runSharedRestore(context, client, { retry: false });
    await act(async () => {
      held.resolve(newTreeUpdate("restored-root"));
      await first;
    });

    expect(second).toBe(first);
    expect(restore).toHaveBeenCalledTimes(1);
  });

  it("should drop a late call with a session the key ring left, without superseding the current restore", async () => {
    const held = deferred<ReturnType<typeof newTreeUpdate>>();
    const restore = jest.fn(() => held.promise);
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();
    const context = createRestoreContext(store, store.dispatch);
    const staleSession = selectKeyRingSession(store.getState());
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();
    act(() => {
      store.dispatch(resetKeyRingState());
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
    });
    const current = runSharedRestore(context, client, retried);
    await waitFor(() => expect(restore).toHaveBeenCalledTimes(1));

    const stale = runSharedRestore(context, client, { retry: false, session: staleSession });
    await act(async () => {
      held.resolve(newTreeUpdate("restored-root"));
      await current;
    });

    await expect(stale).resolves.toEqual({ type: "dropped" });
    await expect(current).resolves.toEqual({ type: "restored" });
    expect(restore).toHaveBeenCalledTimes(1);
    expect(selectKeyRingTreeId(store.getState())).toBe("restored-root");
  });

  describe("restoreForRefresh", () => {
    const resetOnOutdated = new Set(["outdated" as const]);

    it("should restore once for the session it was given and not retry a failure", async () => {
      const restore = jest.fn().mockRejectedValue(new Error("offline"));
      const store = renderStore();
      const session = selectKeyRingSession(store.getState());

      await restoreForRefresh(
        createRestoreContext(store, store.dispatch),
        fakeKeyRingClient({ restore }),
        session,
        resetOnOutdated,
      );

      expect(restore).toHaveBeenCalledTimes(1);
      expect(restore).toHaveBeenCalledWith(session);
      expect(selectIsKeyRingMember(store.getState())).toBe(true);
    });

    it("should reset Ledger Sync on a failure of a category it resets on", async () => {
      const store = renderStore();

      await restoreForRefresh(
        createRestoreContext(store, store.dispatch),
        fakeKeyRingClient({
          restore: jest.fn().mockRejectedValue(new KeyRingOutdatedError("old")),
        }),
        selectKeyRingSession(store.getState()),
        resetOnOutdated,
      );

      expect(selectIsKeyRingMember(store.getState())).toBe(false);
    });

    it("should not reset on the failure of a restore whose client the app replaced", async () => {
      const held = deferred<ReturnType<typeof newTreeUpdate>>();
      const store = renderStore();
      const state = store.getState().trustchain;
      let isReplaced = false;
      const refresh = restoreForRefresh(
        createRestoreContext(store, store.dispatch),
        fakeKeyRingClient({ restore: () => held.promise }),
        selectKeyRingSession(store.getState()),
        new Set(["member-removed" as const]),
        () => isReplaced,
      );
      isReplaced = true;

      await act(async () => {
        held.reject(new KeyRingMemberRemovedError("removed"));
        await refresh;
      });

      expect(store.getState().trustchain).toEqual(state);
    });

    it("should not reset on the failure of a restore a rotation left behind", async () => {
      const held = deferred<ReturnType<typeof newTreeUpdate>>();
      const restore = jest.fn(() => held.promise);
      const store = renderStore();
      const refresh = restoreForRefresh(
        createRestoreContext(store, store.dispatch),
        fakeKeyRingClient({ restore }),
        selectKeyRingSession(store.getState()),
        resetOnOutdated,
      );

      await waitFor(() => expect(restore).toHaveBeenCalledTimes(1));
      act(() => {
        store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
      });
      await act(async () => {
        held.reject(new KeyRingOutdatedError("old"));
        await refresh;
      });

      expect(selectIsKeyRingMember(store.getState())).toBe(true);
      expect(selectKeyRingTreeId(store.getState())).toBe("rotated-root");
    });

    it("should not overwrite the key tree a rotation stored with the restore it held", async () => {
      const held = deferred<ReturnType<typeof newTreeUpdate>>();
      const restore = jest.fn(() => held.promise);
      const store = renderStore();
      const refresh = restoreForRefresh(
        createRestoreContext(store, store.dispatch),
        fakeKeyRingClient({ restore }),
        selectKeyRingSession(store.getState()),
        resetOnOutdated,
      );

      await waitFor(() => expect(restore).toHaveBeenCalledTimes(1));
      act(() => {
        store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
      });
      await act(async () => {
        held.resolve(newTreeUpdate("restored-root"));
        await refresh;
      });

      expect(selectKeyRingTreeId(store.getState())).toBe("rotated-root");
    });

    it("should drop the key tree of a watcher restore that a restore of the recovery superseded", async () => {
      const held = deferred<ReturnType<typeof newTreeUpdate>>();
      const restore = jest.fn(() => held.promise);
      const store = renderStore();
      const context = createRestoreContext(store, store.dispatch);
      const refresh = restoreForRefresh(
        context,
        fakeKeyRingClient({ restore }),
        selectKeyRingSession(store.getState()),
        resetOnOutdated,
      );
      await runSharedRestore(
        context,
        fakeKeyRingClient({ restore: jest.fn().mockResolvedValue(newTreeUpdate("v2-root")) }),
        retried,
      );

      await act(async () => {
        held.resolve(newTreeUpdate("v1-root"));
        await refresh;
      });

      expect(selectKeyRingTreeId(store.getState())).toBe("v2-root");
    });
  });
});
