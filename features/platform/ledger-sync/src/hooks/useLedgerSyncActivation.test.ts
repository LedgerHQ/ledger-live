/**
 * @jest-environment jsdom
 */
import { act } from "@testing-library/react";
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import {
  KeyRingError,
  commitKeyRingTree,
  resetKeyRingState,
  selectKeyRingSession,
  type KeyRingActivation,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import type { LedgerSyncDeviceOutcome } from "../types";
import { deferred, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useLedgerSyncActivation } from "./useLedgerSyncActivation";

function activationOf(rootId: string): KeyRingActivation {
  return { outcome: "created", tree: newTreeUpdate(rootId) };
}

describe("useLedgerSyncActivation", () => {
  it("should activate on the legacy device, store the key tree, then call onActivated", async () => {
    const activation = activationOf("activated-root");
    const activate = jest.fn().mockResolvedValue(activation);
    const callbacks = { onStartRequestUserInteraction: jest.fn() };
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncActivation());
    const session = selectKeyRingSession(store.getState());
    const onActivated = jest.fn(() => {
      expect(selectKeyRingTreeId(store.getState())).toBe("activated-root");
    });

    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      outcome = await result.current({
        allowTreeCreation: true,
        client: fakeKeyRingClient({ activate }),
        session,
        legacyDeviceId: "device-1",
        callbacks,
        onActivated,
      });
    });

    expect(outcome).toEqual({ type: "done" });
    expect(activate).toHaveBeenCalledWith(session, {
      legacyDeviceId: "device-1",
      callbacks,
      allowTreeCreation: true,
    });
    expect(onActivated).toHaveBeenCalledWith(activation);
  });

  it("should drop the key tree of an activation that ends after the key ring was reset", async () => {
    const activation = deferred<KeyRingActivation>();
    const onActivated = jest.fn();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncActivation());
    const session = selectKeyRingSession(store.getState());

    let pending!: Promise<LedgerSyncDeviceOutcome>;
    act(() => {
      pending = result.current({
        allowTreeCreation: true,
        client: fakeKeyRingClient({ activate: () => activation.promise }),
        session,
        onActivated,
      });
    });
    act(() => {
      store.dispatch(resetKeyRingState());
    });
    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      activation.resolve(activationOf("activated-root"));
      outcome = await pending;
    });

    expect(outcome).toEqual({ type: "dropped" });
    expect(onActivated).not.toHaveBeenCalled();
    expect(selectKeyRingTreeId(store.getState())).not.toBe("activated-root");
  });

  it("should drop the key tree of an activation that another key tree replaced while it ran", async () => {
    const activation = deferred<KeyRingActivation>();
    const onActivated = jest.fn();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncActivation());
    const session = selectKeyRingSession(store.getState());
    let pending!: Promise<LedgerSyncDeviceOutcome>;
    act(() => {
      pending = result.current({
        allowTreeCreation: true,
        client: fakeKeyRingClient({ activate: () => activation.promise }),
        session,
        onActivated,
      });
    });
    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    });

    await act(async () => {
      activation.resolve(activationOf("activated-root"));
      await pending;
    });

    await expect(pending).resolves.toEqual({ type: "dropped" });
    expect(selectKeyRingTreeId(store.getState())).toBe("rotated-root");
    expect(onActivated).not.toHaveBeenCalled();
  });

  it.each([
    ["a failure", new KeyRingError("network", "offline")],
    ["a refusal on the device", new KeyRingError("user-refused", "refused")],
  ])("should resolve dropped for %s that ends after the key ring was reset", async (_, error) => {
    const activation = deferred<KeyRingActivation>();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncActivation());
    const session = selectKeyRingSession(store.getState());
    let pending!: Promise<LedgerSyncDeviceOutcome>;
    act(() => {
      pending = result.current({
        allowTreeCreation: true,
        client: fakeKeyRingClient({ activate: () => activation.promise }),
        session,
        onActivated: jest.fn(),
      });
    });
    act(() => {
      store.dispatch(resetKeyRingState());
    });

    await act(async () => {
      activation.reject(error);
      await pending;
    });

    await expect(pending).resolves.toEqual({ type: "dropped" });
  });

  it("should report an error of onActivated as a failure, apart from the device call", async () => {
    const failure = new Error("navigation failed");
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncActivation());

    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      outcome = await result.current({
        allowTreeCreation: true,
        client: fakeKeyRingClient({ activate: () => Promise.resolve(activationOf("activated")) }),
        session: selectKeyRingSession(store.getState()),
        onActivated: () => {
          throw failure;
        },
      });
    });

    expect(outcome).toMatchObject({ type: "failed", error: failure });
    expect(selectKeyRingTreeId(store.getState())).toBe("activated");
  });

  it.each([true, false])("should pass the allowTreeCreation policy %p of the app", async value => {
    const activate = jest.fn().mockResolvedValue(activationOf("root"));
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncActivation());

    await act(() =>
      result.current({
        client: fakeKeyRingClient({ activate }),
        session: selectKeyRingSession(store.getState()),
        allowTreeCreation: value,
        onActivated: jest.fn(),
      }),
    );

    expect(activate.mock.calls[0][1]).toEqual(
      expect.objectContaining({ allowTreeCreation: value }),
    );
  });

  it.each([
    ["already-member", "already-secured-same-seed"],
    ["member-of-other-tree", "already-secured-other-seed"],
    ["not-allowed", "not-allowed"],
    ["no-tree-for-seed", "no-trustchain"],
    ["device-unsupported", "device-unsupported"],
    ["network", "unknown"],
  ] as const)("should resolve a %s failure as %s", async (category, reason) => {
    const error = new KeyRingError(category);
    const onActivated = jest.fn();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncActivation());

    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      outcome = await result.current({
        allowTreeCreation: true,
        client: fakeKeyRingClient({ activate: jest.fn().mockRejectedValue(error) }),
        session: selectKeyRingSession(store.getState()),
        onActivated,
      });
    });

    expect(outcome).toEqual({ type: "failed", reason, error });
    expect(onActivated).not.toHaveBeenCalled();
  });

  it("should resolve a refusal on the device as rejected, not as a failure", async () => {
    const error = new KeyRingError("user-refused");
    const onActivated = jest.fn();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncActivation());

    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      outcome = await result.current({
        allowTreeCreation: true,
        client: fakeKeyRingClient({ activate: jest.fn().mockRejectedValue(error) }),
        session: selectKeyRingSession(store.getState()),
        onActivated,
      });
    });

    expect(outcome).toEqual({ type: "rejected", error });
    expect(onActivated).not.toHaveBeenCalled();
  });

  it("should resolve the error of assertReady without activating", async () => {
    const error = new Error("memberCredentials is not set");
    const activate = jest.fn();
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncActivation());

    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      outcome = await result.current({
        allowTreeCreation: true,
        client: fakeKeyRingClient({ activate }),
        session: selectKeyRingSession(store.getState()),
        assertReady: () => {
          throw error;
        },
        onActivated: jest.fn(),
      });
    });

    expect(outcome).toEqual({ type: "failed", reason: "unknown", error });
    expect(activate).not.toHaveBeenCalled();
  });

  it("should resolve the error onActivated throws, the key tree stored", async () => {
    const error = new Error("navigation failed");
    const { result, store } = renderLedgerSyncHook(() => useLedgerSyncActivation());

    let outcome: LedgerSyncDeviceOutcome | undefined;
    await act(async () => {
      outcome = await result.current({
        allowTreeCreation: true,
        client: fakeKeyRingClient({ activate: jest.fn().mockResolvedValue(activationOf("root")) }),
        session: selectKeyRingSession(store.getState()),
        onActivated: () => {
          throw error;
        },
      });
    });

    expect(outcome).toEqual({ type: "failed", reason: "unknown", error });
    expect(selectKeyRingTreeId(store.getState())).toBe("root");
  });

  it("should keep the same function across renders", () => {
    const { result, rerender } = renderLedgerSyncHook(() => useLedgerSyncActivation());
    const activate = result.current;
    rerender();
    expect(result.current).toBe(activate);
  });
});
