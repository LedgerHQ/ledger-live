/**
 * @jest-environment jsdom
 */
import { useEffect } from "react";
import { act, waitFor } from "@testing-library/react";
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import {
  KeyRingError,
  KeyRingPairingClosedError,
  commitKeyRingTree,
  resetKeyRingState,
  selectKeyRingSession,
  type KeyRingAcceptMembershipRequestOptions,
  type KeyRingSession,
  type KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import type { LedgerSyncPairingHostOptions } from "../types";
import { flushAnalytics, listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { deferred, fakeStream, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { ledgerSyncApi } from "../internals/api";
import { useLedgerSyncMembers } from "./useLedgerSyncMembers";
import { useLedgerSyncPairingHost } from "./useLedgerSyncPairingHost";

type HostPairing = (
  session: KeyRingSession,
  options: KeyRingAcceptMembershipRequestOptions,
) => Promise<KeyRingTreeUpdate | null>;

const MEMBERS_INVALIDATED = "ledgerSyncApi/invalidateTags";
const NOT_MEMBER = mockKeyRingState({ trustchain: null });

function renderHost(
  acceptMembershipRequest: jest.Mock<ReturnType<HostPairing>, Parameters<HostPairing>>,
  options: Partial<LedgerSyncPairingHostOptions> = {},
  trustchain = mockKeyRingState(),
) {
  const sequence: string[] = [];
  const vendor = listenToAnalytics(sequence);
  const callbacks = {
    onDisplayDigits: jest.fn((digits: string) => {
      sequence.push(`digits:${digits}`);
    }),
    onPaired: jest.fn(() => {
      sequence.push("onPaired");
    }),
    onDigitsCleared: jest.fn(() => {
      sequence.push("onDigitsCleared");
    }),
    onFailure: jest.fn(),
    onDropped: jest.fn(),
  };
  const rendered = renderLedgerSyncHook(
    () =>
      useLedgerSyncPairingHost({
        client: fakeKeyRingClient({ acceptMembershipRequest }),
        memberName: "Desktop",
        startBinding: "session",
        notifyPaired: "before-members-refresh",
        getActivatedEventProperties: () => ({ flow: "Ledger Sync" }),
        ...callbacks,
        ...options,
      }),
    { trustchain, sequence },
  );
  sequence.length = 0;
  return { ...rendered, ...callbacks, sequence, vendor };
}

function pairingThat(
  run: (options: KeyRingAcceptMembershipRequestOptions) => Promise<KeyRingTreeUpdate | null>,
) {
  return jest.fn<ReturnType<HostPairing>, Parameters<HostPairing>>((_session, options) =>
    run(options),
  );
}

afterEach(stopAnalytics);

function renderOverlap() {
  const first = deferred<KeyRingTreeUpdate | null>();
  const second = deferred<KeyRingTreeUpdate | null>();
  const runs = [first, second];
  let index = 0;
  const rendered = renderHost(
    pairingThat(options => {
      options.onDisplayQRCode(`ledgerlive://pairing-${index}`);
      const run = runs[index];
      index += 1;
      return run.promise;
    }),
    {},
    NOT_MEMBER,
  );
  return { ...rendered, first, second };
}

describe("useLedgerSyncPairingHost", () => {
  it("should show the QR code URL and pass the digits to the app", async () => {
    const acceptMembershipRequest = pairingThat(options => {
      options.onDisplayQRCode("https://pairing.test/qr");
      options.onDisplayDigits("123");
      return new Promise(() => undefined);
    });
    const { result, onDisplayDigits } = renderHost(acceptMembershipRequest);

    act(() => result.current.start());

    await waitFor(() => expect(result.current.url).toBe("https://pairing.test/qr"));
    expect(onDisplayDigits).toHaveBeenCalledWith("123");
    expect(result.current.isLoading).toBe(true);
    expect(acceptMembershipRequest.mock.calls[0][1].memberName).toBe("Desktop");
  });

  it("should not start without a member key", () => {
    const acceptMembershipRequest = pairingThat(() => new Promise(() => undefined));
    const { result } = renderHost(
      acceptMembershipRequest,
      {},
      mockKeyRingState({ memberCredentials: null }),
    );

    act(() => result.current.start());

    expect(acceptMembershipRequest).not.toHaveBeenCalled();
  });

  it.each([
    ["before-members-refresh", ["onPaired", MEMBERS_INVALIDATED, "onDigitsCleared"]],
    ["after-members-refresh", [MEMBERS_INVALIDATED, "onPaired", "onDigitsCleared"]],
  ] as const)(
    "should store the key tree, then notify the app %s",
    async (notifyPaired, expected) => {
      const acceptMembershipRequest = pairingThat(async options => {
        options.onDisplayQRCode("https://pairing.test/qr");
        return newTreeUpdate("paired-root");
      });
      const { result, sequence, store } = renderHost(acceptMembershipRequest, { notifyPaired });

      act(() => result.current.start());

      await waitFor(() => expect(sequence).toContain("onDigitsCleared"));
      expect(sequence).toEqual(["trustchain/keyRingTreeSet", ...expected]);
      expect(selectKeyRingTreeId(store.getState())).toBe("paired-root");
      expect(result.current.url).toBeNull();
    },
  );

  it("should track the activation when the instance joins its first key tree", async () => {
    const acceptMembershipRequest = pairingThat(async () => newTreeUpdate());
    const { result, onDigitsCleared, vendor } = renderHost(acceptMembershipRequest, {}, NOT_MEMBER);

    act(() => result.current.start());

    await waitFor(() => expect(onDigitsCleared).toHaveBeenCalled());
    await flushAnalytics();
    expect(vendor).toHaveBeenCalledWith("ledgersync_activated", { flow: "Ledger Sync" });
  });

  it("should not track the activation when the instance was already a member", async () => {
    const acceptMembershipRequest = pairingThat(async () => newTreeUpdate());
    const { result, onDigitsCleared, vendor } = renderHost(acceptMembershipRequest);

    act(() => result.current.start());

    await waitFor(() => expect(onDigitsCleared).toHaveBeenCalled());
    await flushAnalytics();
    expect(vendor).not.toHaveBeenCalled();
  });

  it("should notify the app without storing anything when the pairing ends without a key tree", async () => {
    const acceptMembershipRequest = pairingThat(async () => null);
    const { result, sequence, onPaired } = renderHost(acceptMembershipRequest, {}, NOT_MEMBER);

    act(() => result.current.start());

    await waitFor(() => expect(onPaired).toHaveBeenCalled());
    expect(sequence).not.toContain("trustchain/keyRingTreeSet");
    expect(sequence).not.toContain("track");
  });

  it("should show a new QR code when the channel closed after 30 seconds", async () => {
    const acceptMembershipRequest = pairingThat(() => new Promise(() => undefined));
    acceptMembershipRequest.mockImplementationOnce(() =>
      Promise.reject(new KeyRingPairingClosedError("closed", { elapsedMs: 30_000 })),
    );
    const { result, onFailure } = renderHost(acceptMembershipRequest);

    act(() => result.current.start());

    await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalledTimes(2));
    expect(onFailure).not.toHaveBeenCalled();
  });

  it("should neither restart nor report a channel closed before 30 seconds", async () => {
    const acceptMembershipRequest = pairingThat(() =>
      Promise.reject(new KeyRingPairingClosedError("closed", { elapsedMs: 29_999 })),
    );
    const { result, onFailure } = renderHost(acceptMembershipRequest);

    act(() => result.current.start());

    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(acceptMembershipRequest).toHaveBeenCalledTimes(1);
    expect(onFailure).not.toHaveBeenCalled();
  });

  it("should report any other failure with its category and a restart", async () => {
    const error = new KeyRingError("pairing-protocol");
    const acceptMembershipRequest = pairingThat(() => new Promise(() => undefined));
    acceptMembershipRequest.mockImplementationOnce(() => Promise.reject(error));
    const { result, onFailure } = renderHost(acceptMembershipRequest);

    act(() => result.current.start());

    await waitFor(() => expect(onFailure).toHaveBeenCalledTimes(1));
    const [failure] = onFailure.mock.calls[0];
    expect(failure.category).toBe("pairing-protocol");
    expect(failure.error).toBe(error);

    act(() => failure.restart());
    await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalledTimes(2));
  });

  it("should report an error that is not a key ring error without a category", async () => {
    const error = new Error("boom");
    const acceptMembershipRequest = pairingThat(() => Promise.reject(error));
    const { result, onFailure } = renderHost(acceptMembershipRequest);

    act(() => result.current.start());

    await waitFor(() => expect(onFailure).toHaveBeenCalled());
    expect(onFailure.mock.calls[0][0]).toEqual(
      expect.objectContaining({ category: undefined, error }),
    );
  });

  it("should change start with the key tree and pair the captured session with the session binding", async () => {
    const acceptMembershipRequest = pairingThat(() => new Promise(() => undefined));
    const { result, store } = renderHost(acceptMembershipRequest, { startBinding: "session" });
    const firstStart = result.current.start;
    const firstSession = selectKeyRingSession(store.getState());

    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    });
    expect(result.current.start).not.toBe(firstStart);

    act(() => firstStart());
    await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalled());
    expect(acceptMembershipRequest.mock.calls[0][0]).toBe(firstSession);
  });

  it("should keep start across key tree changes and pair the latest session with the member key binding", async () => {
    const acceptMembershipRequest = pairingThat(() => new Promise(() => undefined));
    const { result, store } = renderHost(acceptMembershipRequest, { startBinding: "member-key" });
    const firstStart = result.current.start;

    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    });
    expect(result.current.start).toBe(firstStart);

    act(() => firstStart());
    await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalled());
    expect(acceptMembershipRequest.mock.calls[0][0]).toBe(selectKeyRingSession(store.getState()));
  });

  it("should start one pairing from an effect while the pairing is pending", async () => {
    const acceptMembershipRequest = pairingThat(options => {
      options.onDisplayQRCode("https://pairing.test/qr");
      return new Promise(() => undefined);
    });
    // As mobile does: the QR code step starts the pairing from an effect on `start`.
    const { result } = renderLedgerSyncHook(() => {
      const host = useLedgerSyncPairingHost({
        client: fakeKeyRingClient({ acceptMembershipRequest }),
        memberName: "Mobile",
        startBinding: "member-key",
        notifyPaired: "after-members-refresh",
        onDisplayDigits: () => undefined,
        onPaired: () => undefined,
        onDigitsCleared: () => undefined,
        getActivatedEventProperties: () => ({}),
        onFailure: () => undefined,
        onDropped: () => undefined,
      });
      const { start } = host;
      useEffect(() => {
        start();
      }, [start]);
      return host;
    });

    await waitFor(() => expect(result.current.url).toBe("https://pairing.test/qr"));
    await act(() => new Promise(resolve => setTimeout(resolve, 100)));
    expect(acceptMembershipRequest).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(true);
  });

  it("should tell the app of a pairing dropped before any render that followed its start", async () => {
    const acceptMembershipRequest = pairingThat(() => Promise.resolve(null));
    const { result, store, onDropped, onPaired, onFailure } = renderHost(acceptMembershipRequest);

    // The reset and the start in one tick: the start still holds the session from before it.
    await act(async () => {
      store.dispatch(resetKeyRingState());
      result.current.start();
    });

    await waitFor(() => expect(onDropped).toHaveBeenCalledTimes(1));
    expect(acceptMembershipRequest).not.toHaveBeenCalled();
    expect(onPaired).not.toHaveBeenCalled();
    expect(onFailure).not.toHaveBeenCalled();
    expect(result.current.error).toBeNull();
  });

  describe("when Ledger Sync is reset while the pairing runs", () => {
    it("should drop its key tree, clear the QR code and tell the app once, with no other callback", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const acceptMembershipRequest = pairingThat(options => {
        options.onDisplayQRCode("ledgerlive://pairing");
        return held.promise;
      });
      const { result, store, onPaired, onDigitsCleared, onFailure, onDropped, vendor } = renderHost(
        acceptMembershipRequest,
        {},
        NOT_MEMBER,
      );
      act(() => result.current.start());
      await waitFor(() => expect(result.current.url).toBe("ledgerlive://pairing"));
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        held.resolve(newTreeUpdate("paired-root"));
        await held.promise;
      });

      expect(selectKeyRingTreeId(store.getState())).not.toBe("paired-root");
      expect(result.current.url).toBeNull();
      expect(result.current.error).toBeNull();
      expect(onDropped).toHaveBeenCalledTimes(1);
      expect(onPaired).not.toHaveBeenCalled();
      expect(onDigitsCleared).not.toHaveBeenCalled();
      expect(onFailure).not.toHaveBeenCalled();
      await flushAnalytics();
      expect(vendor).not.toHaveBeenCalled();
    });

    it("should tell the app it was dropped when it ended without a key tree", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const { result, store, onPaired, onDropped } = renderHost(pairingThat(() => held.promise));
      act(() => result.current.start());
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        held.resolve(null);
        await held.promise;
      });

      expect(onDropped).toHaveBeenCalledTimes(1);
      expect(onPaired).not.toHaveBeenCalled();
    });

    it("should drop its late failure: no report, no restart, the app is told it was dropped", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const { result, store, onFailure, onDropped } = renderHost(pairingThat(() => held.promise));
      act(() => result.current.start());
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        held.reject(new KeyRingError("pairing-protocol"));
        await held.promise.catch(() => undefined);
      });

      expect(onFailure).not.toHaveBeenCalled();
      expect(onDropped).toHaveBeenCalledTimes(1);
      // The failed request is forgotten: no error page for a pairing nobody waits for.
      expect(result.current.error).toBeNull();
    });

    it("should end silently, leaving the QR code of a pairing started since", async () => {
      const first = deferred<KeyRingTreeUpdate | null>();
      const second = deferred<KeyRingTreeUpdate | null>();
      const runs = [first, second];
      let index = 0;
      const { result, store, onDropped } = renderHost(
        pairingThat(options => {
          const run = runs[index];
          options.onDisplayQRCode(`ledgerlive://pairing-${index}`);
          index += 1;
          return run.promise;
        }),
        {},
        NOT_MEMBER,
      );
      act(() => result.current.start());
      await waitFor(() => expect(result.current.url).toBe("ledgerlive://pairing-0"));
      act(() => {
        store.dispatch(resetKeyRingState());
      });
      await waitFor(() => expect(store.getState().trustchain.memberCredentials).not.toBeNull());
      act(() => result.current.start());
      await waitFor(() => expect(result.current.url).toBe("ledgerlive://pairing-1"));

      await act(async () => {
        first.resolve(null);
        await first.promise;
      });

      expect(onDropped).not.toHaveBeenCalled();
      expect(result.current.url).toBe("ledgerlive://pairing-1");
    });

    it("should tell each hook of one store about its own dropped pairing, whatever the other started", async () => {
      const first = deferred<KeyRingTreeUpdate | null>();
      const second = deferred<KeyRingTreeUpdate | null>();
      const onDroppedFirst = jest.fn();
      const onDroppedSecond = jest.fn();
      const client = (held: typeof first, url: string) =>
        fakeKeyRingClient({
          acceptMembershipRequest: pairingThat(options => {
            options.onDisplayQRCode(url);
            return held.promise;
          }),
        });
      const base = {
        memberName: "Desktop",
        startBinding: "session",
        notifyPaired: "before-members-refresh",
        getActivatedEventProperties: () => ({ flow: "Ledger Sync" }),
        onDisplayDigits: jest.fn(),
        onPaired: jest.fn(),
        onDigitsCleared: jest.fn(),
        onFailure: jest.fn(),
      } as const;
      const { result, store } = renderLedgerSyncHook(() => ({
        first: useLedgerSyncPairingHost({
          ...base,
          client: client(first, "ledgerlive://first"),
          onDropped: onDroppedFirst,
        }),
        second: useLedgerSyncPairingHost({
          ...base,
          client: client(second, "ledgerlive://second"),
          onDropped: onDroppedSecond,
        }),
      }));
      act(() => result.current.first.start());
      await waitFor(() => expect(result.current.first.url).toBe("ledgerlive://first"));
      act(() => result.current.second.start());
      await waitFor(() => expect(result.current.second.url).toBe("ledgerlive://second"));

      act(() => {
        store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
      });
      await act(async () => {
        first.resolve(null);
        second.resolve(null);
        await Promise.all([first.promise, second.promise]);
      });

      expect(onDroppedFirst).toHaveBeenCalledTimes(1);
      expect(onDroppedSecond).toHaveBeenCalledTimes(1);
      expect(result.current.first.url).toBeNull();
      expect(result.current.second.url).toBeNull();
    });
  });

  it("should drop the key tree of a pairing that another key tree replaced while it ran", async () => {
    const held = deferred<KeyRingTreeUpdate | null>();
    const { result, store, onPaired, onDropped, onDigitsCleared } = renderHost(
      pairingThat(options => {
        options.onDisplayQRCode("ledgerlive://pairing");
        return held.promise;
      }),
    );
    act(() => result.current.start());
    await waitFor(() => expect(result.current.url).toBe("ledgerlive://pairing"));
    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    });

    await act(async () => {
      held.resolve(newTreeUpdate("paired-root"));
      await held.promise;
    });

    expect(selectKeyRingTreeId(store.getState())).toBe("rotated-root");
    expect(result.current.url).toBeNull();
    expect(result.current.error).toBeNull();
    expect(onDropped).toHaveBeenCalledTimes(1);
    expect(onPaired).not.toHaveBeenCalled();
    expect(onDigitsCleared).not.toHaveBeenCalled();
  });

  it("should not tell the app of a dropped pairing for one that ended normally", async () => {
    const { result, onDropped } = renderHost(pairingThat(() => Promise.resolve(null)));

    await act(async () => {
      result.current.start();
    });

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
      "should end the first silently on its late %s, leaving the second one's QR code",
      async (_, settle) => {
        const { result, store, first, onPaired, onDigitsCleared, onFailure, onDropped } =
          renderOverlap();
        act(() => result.current.start());
        await waitFor(() => expect(result.current.url).toBe("ledgerlive://pairing-0"));
        act(() => result.current.start());
        await waitFor(() => expect(result.current.url).toBe("ledgerlive://pairing-1"));

        await act(async () => {
          settle(first);
          await first.promise.catch(() => undefined);
        });

        expect(result.current.url).toBe("ledgerlive://pairing-1");
        expect(selectKeyRingTreeId(store.getState())).not.toBe("first-root");
        expect(onPaired).not.toHaveBeenCalled();
        expect(onDigitsCleared).not.toHaveBeenCalled();
        expect(onFailure).not.toHaveBeenCalled();
        expect(onDropped).not.toHaveBeenCalled();
      },
    );

    it("should still end the second one normally", async () => {
      const { result, first, second, onPaired } = renderOverlap();
      act(() => result.current.start());
      await waitFor(() => expect(result.current.url).toBe("ledgerlive://pairing-0"));
      act(() => result.current.start());
      await waitFor(() => expect(result.current.url).toBe("ledgerlive://pairing-1"));

      await act(async () => {
        first.resolve(null);
        second.resolve(null);
        await Promise.all([first.promise, second.promise]);
      });

      expect(onPaired).toHaveBeenCalledTimes(1);
      expect(result.current.url).toBeNull();
    });
  });

  it("should keep the newer pairing's QR code and digits from an older one that shows its own late", async () => {
    const seen: KeyRingAcceptMembershipRequestOptions[] = [];
    const { result, onDisplayDigits } = renderHost(
      pairingThat(options => {
        seen.push(options);
        return new Promise<never>(() => undefined);
      }),
      {},
      NOT_MEMBER,
    );
    act(() => result.current.start());
    await waitFor(() => expect(seen).toHaveLength(1));
    act(() => result.current.start());
    await waitFor(() => expect(seen).toHaveLength(2));
    act(() => seen[1].onDisplayQRCode("ledgerlive://newer"));

    act(() => {
      seen[0].onDisplayQRCode("ledgerlive://older");
      seen[0].onDisplayDigits("1111");
    });

    expect(result.current.url).toBe("ledgerlive://newer");
    expect(onDisplayDigits).not.toHaveBeenCalled();
    act(() => seen[1].onDisplayDigits("2222"));
    expect(onDisplayDigits).toHaveBeenCalledWith("2222");
  });

  it("should clear the QR code an older pairing showed when a newer one starts", async () => {
    const seen: KeyRingAcceptMembershipRequestOptions[] = [];
    const { result, store } = renderHost(
      pairingThat(options => {
        seen.push(options);
        return new Promise<never>(() => undefined);
      }),
      {},
      NOT_MEMBER,
    );
    act(() => result.current.start());
    await waitFor(() => expect(seen).toHaveLength(1));
    act(() => seen[0].onDisplayQRCode("ledgerlive://older"));
    expect(result.current.url).toBe("ledgerlive://older");
    // The newer pairing waits for the network: nothing replaces the older QR code meanwhile.
    act(() => {
      store.dispatch(ledgerSyncApi.internalActions.onOffline());
    });

    act(() => result.current.start());

    expect(result.current.url).toBeNull();
  });

  it("should refresh the members after the newer pairing succeeds while an older handshake still runs", async () => {
    const newer = deferred<KeyRingTreeUpdate | null>();
    const runs = [new Promise<never>(() => undefined), newer.promise];
    let index = 0;
    const acceptMembershipRequest = pairingThat(() => runs[index++]);
    const listMembers = jest.fn().mockResolvedValue([]);
    const client = fakeKeyRingClient({
      acceptMembershipRequest,
      getStream: () => fakeStream(),
      listMembers,
    });
    const { result } = renderLedgerSyncHook(() => ({
      host: useLedgerSyncPairingHost({
        client,
        memberName: "Desktop",
        startBinding: "member-key",
        notifyPaired: "after-members-refresh",
        getActivatedEventProperties: () => ({ flow: "Ledger Sync" }),
        onDisplayDigits: jest.fn(),
        onPaired: jest.fn(),
        onDigitsCleared: jest.fn(),
        onFailure: jest.fn(),
        onDropped: jest.fn(),
      }),
      members: useLedgerSyncMembers({ client, onError: jest.fn() }),
    }));
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(1));
    act(() => result.current.host.start());
    await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalledTimes(1));
    act(() => result.current.host.start());
    await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalledTimes(2));

    await act(async () => {
      newer.resolve(null);
      await newer.promise;
    });

    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));
  });
});
