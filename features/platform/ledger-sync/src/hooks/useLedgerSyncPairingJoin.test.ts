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
import type { LedgerSyncPairingJoin, LedgerSyncPairingJoinOptions } from "../types";
import { flushAnalytics, listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { deferred, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useLedgerSyncPairingJoin } from "./useLedgerSyncPairingJoin";

type StartOutcome = Awaited<ReturnType<LedgerSyncPairingJoin["start"]>>;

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
  const onDropped = jest.fn();
  const rendered = renderLedgerSyncHook(
    () =>
      useLedgerSyncPairingJoin({
        client: fakeKeyRingClient({ requestMembership }),
        memberName: "Mobile",
        getActivatedEventProperties: () => ({ flow: "Ledger Sync" }),
        onJoined,
        onFailure,
        onDropped,
        ...options,
      }),
    { trustchain },
  );
  return { ...rendered, onJoined, onFailure, onDropped, vendor };
}

// A pairing that asked for 4 digits, then waits for `held`.
function askingForDigits(held: { promise: Promise<KeyRingTreeUpdate | null> }) {
  return jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>((_session, options) => {
    options.onRequestPairingCode({ digits: 4, connected: true }, jest.fn());
    return held.promise;
  });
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

    let joined: Promise<StartOutcome | undefined> = Promise.resolve(undefined);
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

    await expect(joined).resolves.toEqual({ type: "joined" });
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

  it("should resolve failed when the app handles the failure", async () => {
    const error = new KeyRingError("pairing-invalid-qr-code");
    const requestMembership = jest.fn().mockRejectedValue(error);
    const onFailure = jest.fn(() => true);
    const { result, store, onJoined } = renderJoin(requestMembership, { onFailure });

    let outcome: StartOutcome | undefined;
    await act(async () => {
      outcome = await result.current.start("url", selectKeyRingSession(store.getState()));
    });

    expect(outcome).toEqual({ type: "failed" });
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

  it("should tell the app of a pairing dropped before any render that followed its start", async () => {
    const { result, store, onDropped, onFailure } = renderJoin(
      jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>(() =>
        Promise.reject(new KeyRingError("pairing-protocol")),
      ),
    );
    const session = selectKeyRingSession(store.getState());

    act(() => {
      store.dispatch(resetKeyRingState());
    });
    // The session from before the reset, run outside act: no render happens before it ends.
    const outcome = await result.current.start("url", session);

    expect(outcome).toEqual({ type: "dropped" });
    expect(onDropped).toHaveBeenCalledTimes(1);
    expect(onFailure).not.toHaveBeenCalled();
  });

  describe("when Ledger Sync is reset while the pairing runs", () => {
    it("should drop its key tree, clear the digits, tell the app once and resolve dropped", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const { result, store, onJoined, onFailure, onDropped, vendor } = renderJoin(
        askingForDigits(held),
      );
      let outcome: StartOutcome | undefined;
      let pending: Promise<StartOutcome | undefined> = Promise.resolve(undefined);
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

      expect(outcome).toEqual({ type: "dropped" });
      expect(result.current.digitsCount).toBeNull();
      expect(onDropped).toHaveBeenCalledTimes(1);
      expect(onFailure).not.toHaveBeenCalled();
      expect(selectKeyRingTreeId(store.getState())).not.toBe("joined-root");
      expect(onJoined).not.toHaveBeenCalled();
      await flushAnalytics();
      expect(vendor).not.toHaveBeenCalled();
    });

    it("should resolve dropped for a pairing that ended without a key tree", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const { result, store, onJoined, onDropped } = renderJoin(
        jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>(() => held.promise),
      );
      let outcome: StartOutcome | undefined;
      let pending: Promise<StartOutcome | undefined> = Promise.resolve(undefined);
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

      expect(outcome).toEqual({ type: "dropped" });
      expect(onDropped).toHaveBeenCalledTimes(1);
      expect(onJoined).not.toHaveBeenCalled();
    });

    it("should drop its late failure: the app is not asked to handle it, nothing is thrown", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const { result, store, onFailure, onDropped } = renderJoin(
        jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>(() => held.promise),
      );
      let outcome: StartOutcome | undefined;
      let pending: Promise<StartOutcome | undefined> = Promise.resolve(undefined);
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

      expect(outcome).toEqual({ type: "dropped" });
      expect(onDropped).toHaveBeenCalledTimes(1);
      expect(onFailure).not.toHaveBeenCalled();
    });

    it("should resolve superseded, leaving the digits of a pairing started since", async () => {
      const first = deferred<KeyRingTreeUpdate | null>();
      const second = deferred<KeyRingTreeUpdate | null>();
      const { result, store, onDropped } = renderJoin(
        jest
          .fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>()
          .mockImplementationOnce(() => first.promise)
          .mockImplementationOnce((_session, options) => {
            options.onRequestPairingCode({ digits: 6, connected: true }, jest.fn());
            return second.promise;
          }),
      );
      let outcome: StartOutcome | undefined;
      let pending: Promise<StartOutcome | undefined> = Promise.resolve(undefined);
      act(() => {
        pending = result.current.start("url", selectKeyRingSession(store.getState()));
      });
      act(() => {
        store.dispatch(resetKeyRingState());
      });
      await waitFor(() => expect(store.getState().trustchain.memberCredentials).not.toBeNull());
      act(() => {
        void result.current.start("url", selectKeyRingSession(store.getState()));
      });
      expect(result.current.digitsCount).toBe(6);

      await act(async () => {
        first.resolve(null);
        outcome = await pending;
      });

      expect(outcome).toEqual({ type: "superseded" });
      expect(onDropped).not.toHaveBeenCalled();
      expect(result.current.digitsCount).toBe(6);
    });

    it("should tell each hook of one store about its own dropped pairing, whatever the other started", async () => {
      const first = deferred<KeyRingTreeUpdate | null>();
      const second = deferred<KeyRingTreeUpdate | null>();
      const onDroppedFirst = jest.fn();
      const onDroppedSecond = jest.fn();
      const base = {
        memberName: "Mobile",
        getActivatedEventProperties: () => ({ flow: "Ledger Sync" }),
        onJoined: jest.fn(),
        onFailure: jest.fn(() => false),
      };
      const { result, store } = renderLedgerSyncHook(
        () => ({
          first: useLedgerSyncPairingJoin({
            ...base,
            client: fakeKeyRingClient({ requestMembership: askingForDigits(first) }),
            onDropped: onDroppedFirst,
          }),
          second: useLedgerSyncPairingJoin({
            ...base,
            client: fakeKeyRingClient({ requestMembership: askingForDigits(second) }),
            onDropped: onDroppedSecond,
          }),
        }),
        { trustchain: mockKeyRingState({ trustchain: null }) },
      );
      const session = selectKeyRingSession(store.getState());
      let pendings: Array<Promise<StartOutcome>> = [];
      act(() => {
        pendings = [
          result.current.first.start("url", session),
          result.current.second.start("url", session),
        ];
      });
      await waitFor(() => expect(result.current.first.digitsCount).toBe(4));
      await waitFor(() => expect(result.current.second.digitsCount).toBe(4));

      act(() => {
        store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
      });
      let outcomes: StartOutcome[] = [];
      await act(async () => {
        first.resolve(null);
        second.resolve(null);
        outcomes = await Promise.all(pendings);
      });

      expect(outcomes).toEqual([{ type: "dropped" }, { type: "dropped" }]);
      expect(onDroppedFirst).toHaveBeenCalledTimes(1);
      expect(onDroppedSecond).toHaveBeenCalledTimes(1);
      expect(result.current.first.digitsCount).toBeNull();
      expect(result.current.second.digitsCount).toBeNull();
    });
  });

  it("should drop the key tree of a pairing that another key tree replaced while it ran", async () => {
    const held = deferred<KeyRingTreeUpdate | null>();
    const { result, store, onJoined, onDropped } = renderJoin(askingForDigits(held));
    let pending: Promise<StartOutcome | undefined> = Promise.resolve(undefined);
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
    await expect(pending).resolves.toEqual({ type: "dropped" });
    expect(result.current.digitsCount).toBeNull();
    expect(onDropped).toHaveBeenCalledTimes(1);
    expect(onJoined).not.toHaveBeenCalled();
  });

  it("should not tell the app of a dropped pairing for a success or a handled failure", async () => {
    const onFailure = jest.fn(() => true);
    const { result, store, onDropped } = renderJoin(
      jest.fn().mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("handled")),
      { onFailure },
    );

    await act(async () => {
      await result.current.start("url", selectKeyRingSession(store.getState()));
      await result.current.start("url", selectKeyRingSession(store.getState()));
    });

    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(onDropped).not.toHaveBeenCalled();
  });

  describe("when a second pairing starts while the first one runs, on the same key ring", () => {
    it.each([
      [
        "success",
        (run: ReturnType<typeof deferred<KeyRingTreeUpdate | null>>) =>
          run.resolve(newTreeUpdate("first-root")),
      ],
      [
        "failure",
        (run: ReturnType<typeof deferred<KeyRingTreeUpdate | null>>) =>
          run.reject(new KeyRingError("pairing-protocol")),
      ],
    ])(
      "should resolve the first as superseded on its late %s, leaving the second one's digits",
      async (_, settle) => {
        const first = deferred<KeyRingTreeUpdate | null>();
        const second = deferred<KeyRingTreeUpdate | null>();
        const onFailure = jest.fn(() => true);
        const { result, store, onJoined, onDropped } = renderJoin(
          jest
            .fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>()
            .mockImplementationOnce(() => first.promise)
            .mockImplementationOnce((_session, options) => {
              options.onRequestPairingCode({ digits: 6, connected: true }, jest.fn());
              return second.promise;
            }),
          { onFailure },
        );
        const session = selectKeyRingSession(store.getState());
        let firstOutcome: Promise<StartOutcome | undefined> = Promise.resolve(undefined);
        act(() => {
          firstOutcome = result.current.start("url", session);
        });
        act(() => {
          void result.current.start("url", session);
        });
        await waitFor(() => expect(result.current.digitsCount).toBe(6));

        let outcome: StartOutcome | undefined;
        await act(async () => {
          settle(first);
          outcome = await firstOutcome;
        });

        expect(outcome).toEqual({ type: "superseded" });
        expect(result.current.digitsCount).toBe(6);
        expect(selectKeyRingTreeId(store.getState())).not.toBe("first-root");
        expect(onJoined).not.toHaveBeenCalled();
        expect(onFailure).not.toHaveBeenCalled();
        expect(onDropped).not.toHaveBeenCalled();
      },
    );
  });

  it("should keep the newer pairing's digits and submit target from an older one that asks late", async () => {
    const seen: KeyRingRequestMembershipOptions[] = [];
    const submitOlder = jest.fn();
    const submitNewer = jest.fn();
    const { result, store } = renderJoin(
      jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>((_session, options) => {
        seen.push(options);
        return new Promise<never>(() => undefined);
      }),
    );
    const session = selectKeyRingSession(store.getState());
    act(() => {
      void result.current.start("url-a", session);
      void result.current.start("url-b", session);
    });
    await waitFor(() => expect(seen).toHaveLength(2));
    act(() => seen[1].onRequestPairingCode({ digits: 6, connected: true }, submitNewer));

    act(() => seen[0].onRequestPairingCode({ digits: 4, connected: true }, submitOlder));
    act(() => {
      result.current.sendDigits("123456");
    });

    expect(result.current.digitsCount).toBe(6);
    expect(submitNewer).toHaveBeenCalledWith("123456");
    expect(submitOlder).not.toHaveBeenCalled();
  });

  it("should clear the digits an older pairing asked for when a newer one starts", async () => {
    const seen: KeyRingRequestMembershipOptions[] = [];
    const submitOlder = jest.fn();
    const { result, store } = renderJoin(
      jest.fn<ReturnType<JoinPairing>, Parameters<JoinPairing>>((_session, options) => {
        seen.push(options);
        return new Promise<never>(() => undefined);
      }),
    );
    const session = selectKeyRingSession(store.getState());
    act(() => {
      void result.current.start("url-a", session);
    });
    await waitFor(() => expect(seen).toHaveLength(1));
    act(() => seen[0].onRequestPairingCode({ digits: 4, connected: true }, submitOlder));
    expect(result.current.digitsCount).toBe(4);

    act(() => {
      void result.current.start("url-b", session);
    });
    act(() => {
      result.current.sendDigits("1234");
    });

    expect(result.current.digitsCount).toBeNull();
    expect(submitOlder).not.toHaveBeenCalled();
  });

  it("should reject with an error of onJoined, not report the stored pairing as dropped", async () => {
    const failure = new Error("navigation failed");
    const { result, store, onDropped, onFailure } = renderJoin(
      jest.fn().mockResolvedValue(newTreeUpdate("joined-root")),
      {
        onJoined: () => {
          throw failure;
        },
      },
    );

    await act(async () => {
      await expect(
        result.current.start("url", selectKeyRingSession(store.getState())),
      ).rejects.toBe(failure);
    });

    expect(selectKeyRingTreeId(store.getState())).toBe("joined-root");
    expect(onDropped).not.toHaveBeenCalled();
    expect(onFailure).not.toHaveBeenCalled();
  });
});
