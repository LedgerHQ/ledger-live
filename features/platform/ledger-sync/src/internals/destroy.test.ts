/**
 * @jest-environment jsdom
 */
import { act, waitFor } from "@testing-library/react";
import { selectIsKeyRingMember, selectKeyRingTreeId } from "@domain/entity-key-ring";
import {
  commitKeyRingMemberKey,
  commitKeyRingTree,
  resetKeyRingState,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { LedgerSyncDestroyPartialError } from "../errors";
import { listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import {
  deferred,
  fakeStream,
  mockEnvironmentKeyRingClient,
  newTreeUpdate,
} from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { ledgerSyncApi, type LedgerSyncBackupDeletion, type LedgerSyncDestroyArg } from "./api";
import { createDestroyContext, destroyLedgerSyncBackup, type DestroyRequest } from "./destroy";

const RESET = "trustchain/keyRingReset";

afterEach(stopAnalytics);

function setup() {
  const sequence: string[] = [];
  listenToAnalytics(sequence);
  const { store } = renderLedgerSyncHook(() => null, { sequence });
  sequence.length = 0;
  const context = createDestroyContext(store, store.dispatch);
  const leaveTree = jest.fn().mockResolvedValue({ treeDestroyed: true });
  const client = fakeKeyRingClient({ getStream: () => fakeStream(), destroy: leaveTree });
  const cloudSync = { destroy: jest.fn().mockResolvedValue(undefined) };
  // The real endpoint, as the hook hands it over.
  const deleteBackup = (arg: LedgerSyncDestroyArg) =>
    store.dispatch(ledgerSyncApi.endpoints.destroyLedgerSync.initiate(arg));
  const request = (callbacks: DestroyRequest["callbacks"] = {}): DestroyRequest => ({
    client,
    cloudSync,
    deleteBackup,
    callbacks,
  });
  return { store, context, client, leaveTree, cloudSync, request, sequence };
}

describe("destroyLedgerSyncBackup", () => {
  it("should resolve `destroyed` after the steps of the deletion, in order", async () => {
    const { context, request, sequence } = setup();

    await expect(destroyLedgerSyncBackup(context, request())).resolves.toEqual({
      type: "destroyed",
      treeDestroyed: true,
    });

    expect(sequence).toEqual([RESET, "track", "walletSync/walletSyncUpdate"]);
  });

  it("should resolve `local-reset` for a member without key tree stream", async () => {
    const { store, context, request, cloudSync, leaveTree } = setup();
    const noStream = fakeKeyRingClient({ getStream: () => null });

    const outcome = await destroyLedgerSyncBackup(context, { ...request(), client: noStream });

    expect(outcome).toEqual({ type: "local-reset" });
    expect(cloudSync.destroy).not.toHaveBeenCalled();
    expect(leaveTree).not.toHaveBeenCalled();
    expect(selectKeyRingTreeId(store.getState())).not.toBe("mock-root-id");
  });

  it("should resolve `superseded` without a reset when another key ring is current before any call", async () => {
    const { store, context, request, cloudSync, sequence } = setup();
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();
    const onBeforeReset = jest.fn();

    const outcome = destroyLedgerSyncBackup(context, request({ onBeforeReset }));
    act(() => {
      store.dispatch(resetKeyRingState());
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
      store.dispatch(commitKeyRingTree(newTreeUpdate("joined-again-root")));
    });
    sequence.length = 0;

    await expect(outcome).resolves.toEqual({ type: "superseded", backupDeleted: false });
    expect(cloudSync.destroy).not.toHaveBeenCalled();
    expect(onBeforeReset).not.toHaveBeenCalled();
    expect(sequence).toEqual([]);
    expect(selectKeyRingTreeId(store.getState())).toBe("joined-again-root");
  });

  it("should still reset after a rotation of the key tree while the deletion ran", async () => {
    const { store, context, request, cloudSync } = setup();
    const deletion = deferred<void>();
    cloudSync.destroy.mockReturnValueOnce(deletion.promise);

    const outcome = destroyLedgerSyncBackup(context, request());
    await waitFor(() => expect(cloudSync.destroy).toHaveBeenCalledTimes(1));
    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    });
    await act(async () => {
      deletion.resolve();
      await outcome;
    });

    await expect(outcome).resolves.toEqual({ type: "destroyed", treeDestroyed: true });
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
  });

  it("should call onError once and reject with the error of a failed deletion", async () => {
    const { context, request, cloudSync } = setup();
    const failure = new Error("Cloud Sync down");
    const onError = jest.fn();
    cloudSync.destroy.mockRejectedValueOnce(failure);

    await expect(destroyLedgerSyncBackup(context, request({ onError }))).rejects.toBe(failure);

    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("should run both callbacks and the reset when the first callback throws, and rethrow the first error", async () => {
    const { store, context, request, sequence } = setup();
    const first = new Error("before");
    const onAfterReset = jest.fn(() => {
      throw new Error("after");
    });

    await expect(
      destroyLedgerSyncBackup(
        context,
        request({
          onBeforeReset: () => {
            throw first;
          },
          onAfterReset,
        }),
      ),
    ).rejects.toBe(first);

    expect(onAfterReset).toHaveBeenCalledTimes(1);
    expect(sequence).toEqual([RESET, "track", "walletSync/walletSyncUpdate"]);
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
  });

  it("should not share a deletion between two clients", async () => {
    const { context, request, cloudSync } = setup();
    const deletion = deferred<void>();
    cloudSync.destroy.mockReturnValueOnce(deletion.promise);
    const otherClient = fakeKeyRingClient({ getStream: () => null });

    const first = destroyLedgerSyncBackup(context, request());
    const second = destroyLedgerSyncBackup(context, { ...request(), client: otherClient });
    await act(async () => {
      deletion.resolve();
      await Promise.all([first, second]);
    });

    expect(second).not.toBe(first);
    await expect(second).resolves.toEqual({ type: "local-reset" });
  });

  it("should not carry the memory of a half deletion to another store", async () => {
    const first = setup();
    first.leaveTree.mockRejectedValueOnce(new Error("leaving failed"));
    await expect(destroyLedgerSyncBackup(first.context, first.request())).rejects.toBeInstanceOf(
      LedgerSyncDestroyPartialError,
    );

    const second = setup();
    await destroyLedgerSyncBackup(second.context, second.request());

    expect(first.cloudSync.destroy).toHaveBeenCalledTimes(1);
    expect(second.cloudSync.destroy).toHaveBeenCalledTimes(1);
  });

  it("should map each deletion of the endpoint to an outcome", async () => {
    const { context, request } = setup();
    const deletions: [LedgerSyncBackupDeletion, unknown][] = [
      [{ type: "no-member-key" }, { type: "unavailable", reason: "no-member-key" }],
      [{ type: "superseded" }, { type: "superseded", backupDeleted: false }],
    ];
    for (const [deletion, expected] of deletions) {
      const outcome = await destroyLedgerSyncBackup(context, {
        ...request(),
        deleteBackup: () => ({ unwrap: () => Promise.resolve(deletion) }),
      });
      expect(outcome).toEqual(expected);
    }
  });
});
