/**
 * @jest-environment jsdom
 */
import { act, waitFor } from "@testing-library/react";
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import {
  KeyRingMemberRemovedError,
  resetKeyRingState,
  type KeyRingClient,
} from "@features/platform-key-ring";
import { deferred, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useRestoreKeyRing } from "./useRestoreKeyRing";

describe("useRestoreKeyRing", () => {
  it("should not restore on mount", () => {
    const restore = jest.fn();
    renderLedgerSyncHook(() => useRestoreKeyRing(fakeKeyRingClient({ restore })));
    expect(restore).not.toHaveBeenCalled();
  });

  it("should restore the key tree and store it when refetched", async () => {
    const restore = jest.fn().mockResolvedValue(newTreeUpdate("restored-root"));
    const { result, store } = renderLedgerSyncHook(() =>
      useRestoreKeyRing(fakeKeyRingClient({ restore })),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.refetch();
    });

    expect(outcome).toEqual({ type: "restored" });
    expect(restore).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(selectKeyRingTreeId(store.getState())).toBe("restored-root"));
  });

  it("should share the restore in flight between every caller, then restore again once it settled", async () => {
    const tree = deferred<ReturnType<typeof newTreeUpdate>>();
    const restore = jest.fn(() => tree.promise);
    const client = fakeKeyRingClient({ restore });
    const { result } = renderLedgerSyncHook(() => ({
      first: useRestoreKeyRing(client),
      second: useRestoreKeyRing(client),
    }));

    const restored = { type: "restored" };
    let outcomes!: Promise<unknown[]>;
    act(() => {
      outcomes = Promise.all([
        result.current.first.refetch(),
        result.current.second.refetch(),
        result.current.first.refetch(),
      ]);
    });
    await waitFor(() => expect(restore).toHaveBeenCalledTimes(1));
    await act(async () => {
      tree.resolve(newTreeUpdate("restored-root"));
      await outcomes;
    });

    await expect(outcomes).resolves.toEqual([restored, restored, restored]);
    expect(restore).toHaveBeenCalledTimes(1);
    restore.mockResolvedValue(newTreeUpdate("restored-again"));
    await act(() => result.current.first.refetch());
    expect(restore).toHaveBeenCalledTimes(2);
  });

  it("should drop a key tree that arrives after the key ring was reset", async () => {
    const tree = deferred<ReturnType<typeof newTreeUpdate>>();
    const restore = jest.fn(() => tree.promise);
    const { result, store } = renderLedgerSyncHook(() =>
      useRestoreKeyRing(fakeKeyRingClient({ restore })),
    );

    let pending!: ReturnType<typeof result.current.refetch>;
    act(() => {
      pending = result.current.refetch();
    });
    await waitFor(() => expect(restore).toHaveBeenCalledTimes(1));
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

  describe("after the client was replaced by a backend switch", () => {
    async function holdRestoreOfReplacedClient() {
      const held = deferred<ReturnType<typeof newTreeUpdate>>();
      const restore = jest.fn(() => held.promise);
      const rendered = renderLedgerSyncHook((client: KeyRingClient) => useRestoreKeyRing(client), {
        initialProps: fakeKeyRingClient({ restore }),
      });
      let pending!: ReturnType<typeof rendered.result.current.refetch>;
      act(() => {
        pending = rendered.result.current.refetch();
      });
      await waitFor(() => expect(restore).toHaveBeenCalledTimes(1));
      rendered.rerender(fakeKeyRingClient());
      return { ...rendered, held, pending };
    }

    it("should drop a late restored key tree from the old backend", async () => {
      const { store, held, pending } = await holdRestoreOfReplacedClient();
      const before = selectKeyRingTreeId(store.getState());

      await act(async () => {
        held.resolve(newTreeUpdate("old-backend-root"));
        await pending;
      });

      await expect(pending).resolves.toEqual({ type: "dropped" });
      expect(selectKeyRingTreeId(store.getState())).toBe(before);
    });

    it("should drop a late failure from the old backend", async () => {
      const { held, pending } = await holdRestoreOfReplacedClient();
      jest.useFakeTimers();

      held.reject(new KeyRingMemberRemovedError());
      await act(() => jest.advanceTimersByTimeAsync(7_000));
      jest.useRealTimers();

      await expect(pending).resolves.toEqual({ type: "dropped" });
    });
  });

  it("should resolve a failure as failed, without storing anything", async () => {
    const error = new Error("offline backend");
    const restore = jest.fn().mockRejectedValue(error);
    const { result, store } = renderLedgerSyncHook(() =>
      useRestoreKeyRing(fakeKeyRingClient({ restore })),
    );
    const before = selectKeyRingTreeId(store.getState());
    jest.useFakeTimers();

    let pending!: ReturnType<typeof result.current.refetch>;
    act(() => {
      pending = result.current.refetch();
    });
    await act(() => jest.advanceTimersByTimeAsync(7_000));
    jest.useRealTimers();

    await expect(pending).resolves.toEqual({ type: "failed", error });
    expect(restore).toHaveBeenCalledTimes(4);
    expect(selectKeyRingTreeId(store.getState())).toBe(before);
  });
});
