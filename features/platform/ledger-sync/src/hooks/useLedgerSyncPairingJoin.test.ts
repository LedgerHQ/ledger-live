/**
 * @jest-environment jsdom
 */
import { act, waitFor } from "@testing-library/react";
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import {
  KeyRingError,
  commitKeyRingTree,
  resetKeyRingState,
  selectKeyRingSession,
  type KeyRingRequestMembershipOptions,
  type KeyRingSession,
  type KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import type { LedgerSyncPairingJoinOptions } from "../types";
import { flushAnalytics, listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { deferred, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useLedgerSyncPairingJoin } from "./useLedgerSyncPairingJoin";

type JoinPairing = (
  session: KeyRingSession,
  options: KeyRingRequestMembershipOptions,
) => Promise<KeyRingTreeUpdate | null>;

function renderJoin(
  requestMembership: jest.Mock<ReturnType<JoinPairing>, Parameters<JoinPairing>>,
  options: Partial<LedgerSyncPairingJoinOptions> = {},
  trustchain = mockKeyRingState({ trustchain: null }),
) {
  const vendor = listenToAnalytics();
  const onJoined = jest.fn();
  const onFailure = jest.fn(() => false);
  const rendered = renderLedgerSyncHook(
    () =>
      useLedgerSyncPairingJoin({
        client: fakeKeyRingClient({ requestMembership }),
        memberName: "Mobile",
        getActivatedEventProperties: () => ({ flow: "Ledger Sync" }),
        onJoined,
        onFailure,
        ...options,
      }),
    { trustchain },
  );
  return { ...rendered, onJoined, onFailure, vendor };
}

afterEach(stopAnalytics);

describe("useLedgerSyncPairingJoin", () => {
  it("should ask for the digits, send them, store the key tree and track the activation", async () => {
    const requestMembership = jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>(
      (_session, options) =>
        new Promise(resolve => {
          options.onRequestPairingCode({ digits: 3, connected: true }, digits => {
            expect(digits).toBe("123");
            resolve(newTreeUpdate("joined-root"));
          });
        }),
    );
    const { result, store, onJoined, vendor } = renderJoin(requestMembership);
    const session = selectKeyRingSession(store.getState());

    let joined: Promise<true | undefined> = Promise.resolve(undefined);
    act(() => {
      joined = result.current.start("https://pairing.test/qr", session);
    });
    await waitFor(() => expect(result.current.digitsCount).toBe(3));
    act(() => {
      result.current.setInput("123");
    });
    expect(result.current.input).toBe("123");

    let sent = false;
    await act(async () => {
      sent = result.current.sendDigits("123");
      await joined;
    });

    await expect(joined).resolves.toBe(true);
    expect(sent).toBe(true);
    expect(requestMembership).toHaveBeenCalledWith(
      session,
      expect.objectContaining({
        memberName: "Mobile",
        scannedUrl: "https://pairing.test/qr",
      }),
    );
    expect(selectKeyRingTreeId(store.getState())).toBe("joined-root");
    expect(onJoined).toHaveBeenCalledTimes(1);
    expect(result.current.digitsCount).toBeNull();
    expect(result.current.input).toBeNull();
    await flushAnalytics();
    expect(vendor).toHaveBeenCalledWith("ledgersync_activated", { flow: "Ledger Sync" });
  });

  it("should not track the activation when the instance was already a member", async () => {
    const requestMembership = jest.fn().mockResolvedValue(newTreeUpdate());
    const { result, store, onJoined, vendor } = renderJoin(
      requestMembership,
      {},
      mockKeyRingState(),
    );

    await act(() => result.current.start("url", selectKeyRingSession(store.getState())));

    expect(onJoined).toHaveBeenCalledTimes(1);
    await flushAnalytics();
    expect(vendor).not.toHaveBeenCalled();
  });

  it("should resolve undefined when the app handles the failure", async () => {
    const error = new KeyRingError("pairing-invalid-qr-code");
    const requestMembership = jest.fn().mockRejectedValue(error);
    const onFailure = jest.fn(() => true);
    const { result, store, onJoined } = renderJoin(requestMembership, { onFailure });

    let outcome: true | undefined = true;
    await act(async () => {
      outcome = await result.current.start("url", selectKeyRingSession(store.getState()));
    });

    expect(outcome).toBeUndefined();
    expect(onFailure).toHaveBeenCalledWith(error);
    expect(onJoined).not.toHaveBeenCalled();
  });

  it("should throw again a failure the app does not handle", async () => {
    const error = new Error("boom");
    const requestMembership = jest.fn().mockRejectedValue(error);
    const { result, store } = renderJoin(requestMembership);

    await act(() =>
      expect(result.current.start("url", selectKeyRingSession(store.getState()))).rejects.toBe(
        error,
      ),
    );
  });

  it("should send nothing before the pairing asks for digits", () => {
    const { result } = renderJoin(jest.fn());
    expect(result.current.sendDigits("123")).toBe(true);
  });

  describe("when Ledger Sync is reset while the pairing runs", () => {
    it("should drop its key tree, resolve undefined and call no success callback or tracking", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const requestMembership = jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>(
        () => held.promise,
      );
      const { result, store, onJoined, vendor } = renderJoin(requestMembership);
      let outcome: true | undefined = true;
      let pending: Promise<true | undefined> = Promise.resolve(undefined);
      act(() => {
        pending = result.current.start("url", selectKeyRingSession(store.getState()));
      });
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        held.resolve(newTreeUpdate("joined-root"));
        outcome = await pending;
      });

      expect(outcome).toBeUndefined();
      expect(selectKeyRingTreeId(store.getState())).not.toBe("joined-root");
      expect(onJoined).not.toHaveBeenCalled();
      await flushAnalytics();
      expect(vendor).not.toHaveBeenCalled();
    });

    it("should resolve undefined for a pairing that ended without a key tree", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const { result, store, onJoined } = renderJoin(
        jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>(() => held.promise),
      );
      let outcome: true | undefined = true;
      let pending: Promise<true | undefined> = Promise.resolve(undefined);
      act(() => {
        pending = result.current.start("url", selectKeyRingSession(store.getState()));
      });
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        held.resolve(null);
        outcome = await pending;
      });

      expect(outcome).toBeUndefined();
      expect(onJoined).not.toHaveBeenCalled();
    });

    it("should swallow its late failure: the app is not asked to handle it, nothing is thrown", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const { result, store, onFailure } = renderJoin(
        jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>(() => held.promise),
      );
      let outcome: true | undefined = true;
      let pending: Promise<true | undefined> = Promise.resolve(undefined);
      act(() => {
        pending = result.current.start("url", selectKeyRingSession(store.getState()));
      });
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        held.reject(new Error("late"));
        outcome = await pending;
      });

      expect(outcome).toBeUndefined();
      expect(onFailure).not.toHaveBeenCalled();
    });
  });

  it("should drop the key tree of a pairing that another key tree replaced while it ran", async () => {
    const held = deferred<KeyRingTreeUpdate | null>();
    const { result, store, onJoined } = renderJoin(
      jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>(() => held.promise),
    );
    let pending: Promise<true | undefined> = Promise.resolve(undefined);
    act(() => {
      pending = result.current.start("url", selectKeyRingSession(store.getState()));
    });
    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    });

    await act(async () => {
      held.resolve(newTreeUpdate("joined-root"));
      await pending;
    });

    expect(selectKeyRingTreeId(store.getState())).toBe("rotated-root");
    expect(onJoined).not.toHaveBeenCalled();
  });
});
