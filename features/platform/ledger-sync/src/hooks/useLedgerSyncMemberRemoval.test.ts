/**
 * @jest-environment jsdom
 */
import { act } from "@testing-library/react";
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import {
  KeyRingError,
  KeyRingMemberRemovedError,
  assertKeyRingMember,
  commitKeyRingTree,
  resetKeyRingState,
  selectKeyRingSession,
} from "@features/platform-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import type { LedgerSyncDeviceOutcome } from "../types";
import { deferred, member, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useLedgerSyncMemberRemoval } from "./useLedgerSyncMemberRemoval";

const removed = member("member-2");

describe("useLedgerSyncMemberRemoval", () => {
  it("should drop the rotated key tree of a removal that ends after the key ring was reset", async () => {
    const rotated = deferred<ReturnType<typeof newTreeUpdate>>();
    const onRemoved = jest.fn();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncMemberRemoval());
    const session = selectKeyRingSession(store.getState());

    let pending!: Promise<LedgerSyncDeviceOutcome>;
    act(() => {
      pending = result.current({
        client: fakeKeyRingClient({ removeMember: () => rotated.promise }),
        session,
        member: removed,
        onRemoved,
      });
    });
    act(() => {
      store.dispatch(resetKeyRingState());
    });
    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      rotated.resolve(newTreeUpdate("rotated-root"));
      outcome = await pending;
    });

    expect(outcome).toEqual({ type: "dropped" });
    expect(onRemoved).not.toHaveBeenCalled();
    expect(selectKeyRingTreeId(store.getState())).not.toBe("rotated-root");
  });

  it("should drop the key tree of a removal that another key tree replaced while it ran", async () => {
    const rotated = deferred<ReturnType<typeof newTreeUpdate>>();
    const onRemoved = jest.fn();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncMemberRemoval());
    const session = selectKeyRingSession(store.getState());
    let pending!: Promise<LedgerSyncDeviceOutcome>;
    act(() => {
      pending = result.current({
        client: fakeKeyRingClient({ removeMember: () => rotated.promise }),
        session,
        member: removed,
        onRemoved,
      });
    });
    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("paired-root")));
    });

    await act(async () => {
      rotated.resolve(newTreeUpdate("rotated-root"));
      await pending;
    });

    await expect(pending).resolves.toEqual({ type: "dropped" });
    expect(selectKeyRingTreeId(store.getState())).toBe("paired-root");
    expect(onRemoved).not.toHaveBeenCalled();
  });

  it("should resolve dropped for a failure that ends after the key ring was reset", async () => {
    const rotated = deferred<ReturnType<typeof newTreeUpdate>>();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncMemberRemoval());
    const session = selectKeyRingSession(store.getState());
    let pending!: Promise<LedgerSyncDeviceOutcome>;
    act(() => {
      pending = result.current({
        client: fakeKeyRingClient({ removeMember: () => rotated.promise }),
        session,
        member: removed,
        onRemoved: jest.fn(),
      });
    });
    act(() => {
      store.dispatch(resetKeyRingState());
    });

    await act(async () => {
      rotated.reject(new KeyRingError("network", "offline"));
      await pending;
    });

    await expect(pending).resolves.toEqual({ type: "dropped" });
  });

  it("should report an error of onRemoved as a failure, apart from the device call", async () => {
    const failure = new Error("navigation failed");
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncMemberRemoval());

    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      outcome = await result.current({
        client: fakeKeyRingClient({
          removeMember: () => Promise.resolve(newTreeUpdate("rotated")),
        }),
        session: selectKeyRingSession(store.getState()),
        member: removed,
        onRemoved: () => {
          throw failure;
        },
      });
    });

    expect(outcome).toMatchObject({ type: "failed", error: failure });
  });

  it("should remove the member, store the rotated key tree, then call onRemoved", async () => {
    const removeMember = jest.fn().mockResolvedValue(newTreeUpdate("rotated-root"));
    const callbacks = { onEndRequestUserInteraction: jest.fn() };
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncMemberRemoval());
    const session = selectKeyRingSession(store.getState());
    const onRemoved = jest.fn(() => {
      expect(selectKeyRingTreeId(store.getState())).toBe("rotated-root");
    });

    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      outcome = await result.current({
        client: fakeKeyRingClient({ removeMember }),
        session,
        member: removed,
        legacyDeviceId: "device-1",
        callbacks,
        onRemoved,
      });
    });

    expect(outcome).toEqual({ type: "done" });
    expect(removeMember).toHaveBeenCalledWith(session, {
      legacyDeviceId: "device-1",
      member: removed,
      callbacks,
    });
    expect(onRemoved).toHaveBeenCalledTimes(1);
  });

  it("should resolve a not-allowed failure without calling onRemoved", async () => {
    const error = new KeyRingError("not-allowed");
    const onRemoved = jest.fn();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncMemberRemoval());

    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      outcome = await result.current({
        client: fakeKeyRingClient({ removeMember: jest.fn().mockRejectedValue(error) }),
        session: selectKeyRingSession(store.getState()),
        member: removed,
        onRemoved,
      });
    });

    expect(outcome).toEqual({ type: "failed", reason: "not-allowed", error });
    expect(onRemoved).not.toHaveBeenCalled();
  });

  it("should resolve the mobile member check failure without removing", async () => {
    const removeMember = jest.fn();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncMemberRemoval(), {
      trustchain: mockKeyRingState({ trustchain: null }),
    });
    const session = selectKeyRingSession(store.getState());

    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      outcome = await result.current({
        client: fakeKeyRingClient({ removeMember }),
        session,
        member: removed,
        assertReady: () => assertKeyRingMember(session),
        onRemoved: jest.fn(),
      });
    });

    expect(outcome).toEqual({
      type: "failed",
      reason: "unknown",
      error: expect.any(KeyRingMemberRemovedError),
    });
    expect(removeMember).not.toHaveBeenCalled();
  });
});
