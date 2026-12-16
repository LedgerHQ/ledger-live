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
import { deferred, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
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

  describe("when Ledger Sync is reset while the pairing runs", () => {
    it("should drop its key tree and call no success callback or tracking", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const acceptMembershipRequest = pairingThat(() => held.promise);
      const { result, store, onPaired, onDigitsCleared, vendor } = renderHost(
        acceptMembershipRequest,
        {},
        NOT_MEMBER,
      );
      act(() => result.current.start());
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        held.resolve(newTreeUpdate("paired-root"));
        await held.promise;
      });

      expect(selectKeyRingTreeId(store.getState())).not.toBe("paired-root");
      expect(onPaired).not.toHaveBeenCalled();
      expect(onDigitsCleared).not.toHaveBeenCalled();
      await flushAnalytics();
      expect(vendor).not.toHaveBeenCalled();
    });

    it("should call no success callback when it ended without a key tree", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const { result, store, onPaired } = renderHost(pairingThat(() => held.promise));
      act(() => result.current.start());
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        held.resolve(null);
        await held.promise;
      });

      expect(onPaired).not.toHaveBeenCalled();
    });

    it("should ignore its late failure: no report, no restart", async () => {
      const held = deferred<KeyRingTreeUpdate | null>();
      const { result, store, onFailure } = renderHost(pairingThat(() => held.promise));
      act(() => result.current.start());
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        held.reject(new KeyRingError("pairing-protocol"));
        await held.promise.catch(() => undefined);
      });

      expect(onFailure).not.toHaveBeenCalled();
    });
  });

  it("should drop the key tree of a pairing that another key tree replaced while it ran", async () => {
    const held = deferred<KeyRingTreeUpdate | null>();
    const { result, store, onPaired } = renderHost(pairingThat(() => held.promise));
    act(() => result.current.start());
    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    });

    await act(async () => {
      held.resolve(newTreeUpdate("paired-root"));
      await held.promise;
    });

    expect(selectKeyRingTreeId(store.getState())).toBe("rotated-root");
    expect(onPaired).not.toHaveBeenCalled();
  });
});
