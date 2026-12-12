/**
 * @jest-environment jsdom
 */
import { act } from "@testing-library/react";
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import { commitKeyRingMemberKey, resetKeyRingState } from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { deferred, mockEnvironmentKeyRingClient, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { createRestoreContext, runSharedRestore } from "./restore";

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

    const first = runSharedRestore(createRestoreContext(store, store.dispatch), client);
    const second = runSharedRestore(createRestoreContext(store, store.dispatch), client);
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

    await runSharedRestore(context, client);
    await runSharedRestore(context, client);

    expect(restore).toHaveBeenCalledTimes(2);
  });

  it("should not share a restore between two clients, for a client rebuilt while one is pending", async () => {
    const oldTree = deferred<ReturnType<typeof newTreeUpdate>>();
    const oldRestore = jest.fn(() => oldTree.promise);
    const newRestore = jest.fn().mockResolvedValue(newTreeUpdate("new-backend-root"));
    const store = renderStore();
    const context = createRestoreContext(store, store.dispatch);

    const first = runSharedRestore(context, fakeKeyRingClient({ restore: oldRestore }));
    const second = runSharedRestore(context, fakeKeyRingClient({ restore: newRestore }));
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

    const first = runSharedRestore(context, client);
    act(() => {
      store.dispatch(resetKeyRingState());
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
    });
    const second = runSharedRestore(context, client);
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

    const first = runSharedRestore(createRestoreContext(firstStore, firstStore.dispatch), client);
    const second = runSharedRestore(
      createRestoreContext(secondStore, secondStore.dispatch),
      client,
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

  it("should resolve a failure as failed, then restore again", async () => {
    const error = new Error("offline backend");
    const restore = jest.fn().mockRejectedValue(error);
    const client = fakeKeyRingClient({ restore });
    const store = renderStore();
    const context = createRestoreContext(store, store.dispatch);
    jest.useFakeTimers();

    const failed = runSharedRestore(context, client);
    await act(() => jest.advanceTimersByTimeAsync(7_000));
    jest.useRealTimers();

    await expect(failed).resolves.toEqual({ type: "failed", error });
    expect(restore).toHaveBeenCalledTimes(4);
    restore.mockResolvedValue(newTreeUpdate("restored-root"));
    await expect(runSharedRestore(context, client)).resolves.toEqual({ type: "restored" });
  });
});
