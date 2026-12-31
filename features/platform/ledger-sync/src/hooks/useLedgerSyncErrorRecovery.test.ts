/**
 * @jest-environment jsdom
 */
import { setupListeners } from "@reduxjs/toolkit/query";
import { act, waitFor } from "@testing-library/react";
import {
  selectIsKeyRingMember,
  selectKeyRingTreeId,
  type KeyRingState,
} from "@domain/entity-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import {
  commitKeyRingMemberKey,
  commitKeyRingTree,
  KeyRingError,
  KeyRingMemberRemovedError,
  KeyRingNotAllowedError,
  KeyRingOutdatedError,
  KeyRingTreeNotFoundError,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { LedgerSyncMembersUnresolvedError } from "../errors";
import type { LedgerSyncErrorRecoveryOptions } from "../types";
import { listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import {
  deferred,
  fakeStream,
  member,
  mockEnvironmentKeyRingClient,
  newTreeUpdate,
} from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { ledgerSyncApi, membersArgOf } from "../internals/api";
import { useLedgerSyncErrorRecovery } from "./useLedgerSyncErrorRecovery";
import { useLedgerSyncMembers } from "./useLedgerSyncMembers";

const RESET = "trustchain/keyRingReset";

const NO_KEY_TREE = mockKeyRingState({ trustchain: null });
const WITH_KEY_TREE = mockKeyRingState();
const DESKTOP_POLICY = { namedTreeNotFound: "reset", unresolvedMembers: "ignore" } as const;
const MOBILE_POLICY = {
  namedTreeNotFound: "ignore",
  unresolvedMembers: "reset-without-key-tree",
} as const;

function renderRecovery(
  options: Partial<LedgerSyncErrorRecoveryOptions> = {},
  trustchain: KeyRingState = mockKeyRingState(),
) {
  const sequence: string[] = [];
  listenToAnalytics(sequence);
  const client = fakeKeyRingClient({
    invalidateAuth: jest.fn(() => {
      sequence.push("invalidateAuth");
    }),
    restore: jest.fn().mockResolvedValue(newTreeUpdate("restored-root")),
  });
  const onReset = jest.fn(() => {
    sequence.push("onReset");
  });
  const rendered = renderLedgerSyncHook(
    () =>
      useLedgerSyncErrorRecovery({
        client,
        onReset,
        ...DESKTOP_POLICY,
        ...options,
      }),
    { sequence, trustchain },
  );
  sequence.length = 0;
  return { ...rendered, client, onReset, sequence };
}

function api4xx(message: string): Error {
  return Object.assign(new Error(message), { name: "LedgerAPI4xx" });
}

function v1Error(): Error {
  return Object.assign(new Error("TrustchainNotFound"), { name: "TrustchainNotFound" });
}

afterEach(stopAnalytics);

describe("useLedgerSyncErrorRecovery", () => {
  it.each([
    ["member-removed", new KeyRingMemberRemovedError()],
    ["not-allowed", new KeyRingNotAllowedError()],
  ])("should reset, track, call onReset then drop the token on a %s error", (_category, error) => {
    const { result, sequence, store } = renderRecovery();

    act(() => result.current.handleError(error));

    expect(sequence).toEqual([RESET, "track", "onReset", "invalidateAuth"]);
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
  });

  it("should restore the key tree on an outdated error without resetting", async () => {
    const { result, client, sequence, store } = renderRecovery();

    act(() => result.current.handleError(new KeyRingOutdatedError()));

    await waitFor(() => expect(selectKeyRingTreeId(store.getState())).toBe("restored-root"));
    expect(client.restore).toHaveBeenCalledTimes(1);
    expect(sequence).not.toContain(RESET);
  });

  it("should ignore an error it does not recover from", () => {
    const { result, sequence, onReset } = renderRecovery();

    act(() => result.current.handleError(new KeyRingError("network", "offline")));

    expect(sequence).toEqual([]);
    expect(onReset).not.toHaveBeenCalled();
  });

  it.each([
    ["4xx of the backend", api4xx("No such trustchain 02ab")],
    ["key ring error mapped from it", new KeyRingTreeNotFoundError("No such trustchain 02ab")],
  ])("should reset once when the backend lost the key tree, as the %s", (_case, error) => {
    const { result, sequence } = renderRecovery();

    act(() => result.current.handleError(error));

    expect(sequence).toEqual([RESET, "track", "onReset", "invalidateAuth"]);
  });

  it("should ignore a missing key tree while the instance has none", () => {
    const { result, onReset, sequence } = renderRecovery(
      {},
      mockKeyRingState({ trustchain: null }),
    );

    act(() => result.current.handleError(new KeyRingTreeNotFoundError("TrustchainNotFound")));

    expect(onReset).not.toHaveBeenCalled();
    expect(sequence).toEqual([]);
  });

  it("should ignore a refused key that is not in the key tree", () => {
    const { result, onReset } = renderRecovery();

    act(() => result.current.handleError(api4xx("Not a member of trustchain")));

    expect(onReset).not.toHaveBeenCalled();
  });

  it.each([
    ["the desktop policy, without a key tree", DESKTOP_POLICY, NO_KEY_TREE, 0],
    ["the desktop policy, with a key tree", DESKTOP_POLICY, WITH_KEY_TREE, 0],
    ["the mobile policy, without a key tree", MOBILE_POLICY, NO_KEY_TREE, 1],
    ["the mobile policy, with a key tree", MOBILE_POLICY, WITH_KEY_TREE, 0],
  ])("should reset on unresolved members as %s says", (_case, policy, trustchain, resets) => {
    const { result, onReset } = renderRecovery(policy, trustchain);

    act(() =>
      result.current.handleError(new LedgerSyncMembersUnresolvedError(["useGetMembers", null])),
    );

    expect(onReset).toHaveBeenCalledTimes(resets);
  });

  it.each([
    [
      "the client maps it",
      new KeyRingTreeNotFoundError("TrustchainNotFound", { cause: v1Error() }),
    ],
    ["it lost its prototype", v1Error()],
  ])(
    "should reset on a named TrustchainNotFound when %s only with the desktop policy",
    (_case, error) => {
      const desktop = renderRecovery(DESKTOP_POLICY);
      const mobile = renderRecovery(MOBILE_POLICY);

      act(() => desktop.result.current.handleError(error));
      act(() => mobile.result.current.handleError(error));

      expect(desktop.onReset).toHaveBeenCalledTimes(1);
      expect(mobile.onReset).not.toHaveBeenCalled();
      expect(selectIsKeyRingMember(mobile.store.getState())).toBe(true);
    },
  );

  it.each([
    ["a backend 4xx reporting a missing tree", api4xx("No such trustchain 02ab")],
    [
      "its mapped key ring error",
      new KeyRingTreeNotFoundError("No such trustchain 02ab", {
        cause: api4xx("No such trustchain 02ab"),
      }),
    ],
    ["member-removed", new KeyRingMemberRemovedError()],
    ["not-allowed", new KeyRingNotAllowedError()],
  ])("should still reset on %s with the mobile policy", (_case, error) => {
    const { result, sequence } = renderRecovery(MOBILE_POLICY);

    act(() => result.current.handleError(error));

    expect(sequence).toEqual([RESET, "track", "onReset", "invalidateAuth"]);
  });

  it("should forget the members cache with the reset, so a rejoined stream starts clean", async () => {
    const { result, store } = renderRecovery();
    const arg = membersArgOf(
      fakeKeyRingClient({ getStream: () => fakeStream() }),
      fakeStream().ref,
    );
    await store.dispatch(
      ledgerSyncApi.endpoints.listLedgerSyncMembers.initiate(arg, { subscribe: false }),
    );
    expect(Object.keys(store.getState().ledgerSyncApi.queries)).toHaveLength(1);

    act(() => result.current.handleError(new KeyRingMemberRemovedError()));

    expect(Object.keys(store.getState().ledgerSyncApi.queries)).toHaveLength(0);
  });

  it("should not reset on an error that only reads like unresolved members", () => {
    const { result, onReset } = renderRecovery(
      MOBILE_POLICY,
      mockKeyRingState({ trustchain: null }),
    );

    act(() => result.current.handleError(new Error('["useGetMembers",null] data is undefined')));

    expect(onReset).not.toHaveBeenCalled();
  });

  it("should log the error before anything else when the app logs", () => {
    const sequenceRef: { current: string[] } = { current: [] };
    const logError = jest.fn(() => {
      sequenceRef.current.push("logError");
    });
    const { result, sequence } = renderRecovery({ logError });
    sequenceRef.current = sequence;
    const error = new KeyRingMemberRemovedError();

    act(() => result.current.handleError(error));

    expect(logError).toHaveBeenCalledWith(error);
    expect(sequence[0]).toBe("logError");
  });
});

// The apps compose them this way: the members error goes to the recovery, which restores.
describe("useLedgerSyncMembers with useLedgerSyncErrorRecovery", () => {
  it("should not reset a membership joined again on the same stream because of the failure the cache keeps", async () => {
    const refetched = deferred<ReturnType<typeof member>[]>();
    const listMembers = jest
      .fn()
      .mockRejectedValueOnce(new KeyRingMemberRemovedError())
      .mockReturnValueOnce(refetched.promise);
    const client = fakeKeyRingClient({
      getStream: () => fakeStream(),
      listMembers,
      invalidateAuth: jest.fn(),
    });
    const onReset = jest.fn();
    const { store } = renderLedgerSyncHook(() => {
      const { handleError } = useLedgerSyncErrorRecovery({
        client,
        onReset,
        ...DESKTOP_POLICY,
      });
      return useLedgerSyncMembers({ client, onError: handleError });
    });
    await waitFor(() => expect(onReset).toHaveBeenCalledTimes(1));
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();

    act(() => {
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
      store.dispatch(commitKeyRingTree(newTreeUpdate("mock-root-id")));
    });
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));
    await act(() => new Promise(resolve => setTimeout(resolve, 100)));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(selectIsKeyRingMember(store.getState())).toBe(true);
  });

  it("should reset once when two consumers of one cached failure recover from it", async () => {
    const listMembers = jest.fn().mockRejectedValue(new KeyRingMemberRemovedError());
    const client = fakeKeyRingClient({
      getStream: () => fakeStream(),
      listMembers,
      invalidateAuth: jest.fn(),
    });
    const onReset = jest.fn();
    const { store } = renderLedgerSyncHook(() => {
      const { handleError } = useLedgerSyncErrorRecovery({
        client,
        onReset,
        ...DESKTOP_POLICY,
      });
      return [
        useLedgerSyncMembers({ client, onError: handleError }),
        useLedgerSyncMembers({ client, onError: handleError }),
      ];
    });

    await waitFor(() => expect(onReset).toHaveBeenCalled());
    await act(() => new Promise(resolve => setTimeout(resolve, 100)));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(listMembers).toHaveBeenCalledTimes(1);
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
  });

  it("should start one restore for an outdated key tree while that restore is pending", async () => {
    const restore = jest.fn(() => new Promise<never>(() => undefined));
    const listMembers = jest.fn().mockRejectedValue(new KeyRingOutdatedError());
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers, restore });
    const { store } = renderLedgerSyncHook(() => {
      const { handleError } = useLedgerSyncErrorRecovery({
        client,
        onReset: jest.fn(),
        ...DESKTOP_POLICY,
      });
      return useLedgerSyncMembers({ client, onError: handleError });
    });
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(restore).toHaveBeenCalled());

    // The members fail again with a new error while the restore runs: the hook renders again.
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));
    await act(() => new Promise(resolve => setTimeout(resolve, 100)));

    expect(restore).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});
